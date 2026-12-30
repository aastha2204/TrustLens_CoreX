import crypto from "node:crypto";

export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB (supports MP3/WAV/M4A audio)

export const AUDIO_MIME_TYPES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
]);

export const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
  ...AUDIO_MIME_TYPES,
]);

export function isAudioMimeType(mimeType) {
  return AUDIO_MIME_TYPES.has(String(mimeType || "").toLowerCase());
}

function checkMagicBytes(buffer, mimeType) {
  if (!buffer || buffer.length < 4) return false;

  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }

  if (mimeType === "text/plain") {
    // Reject obvious binary/null-byte payloads masquerading as plain text
    const sample = buffer.subarray(0, Math.min(4096, buffer.length));
    for (let i = 0; i < sample.length; i++) {
      if (sample[i] === 0x00) return false;
    }
    return true;
  }

  // Audio magic-byte checks (MP3, WAV, M4A/MP4/AAC)
  if (mimeType === "audio/mpeg" || mimeType === "audio/mp3") {
    const isId3 = buffer.subarray(0, 3).toString("ascii") === "ID3";
    const isMpegFrame = buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
    return isId3 || isMpegFrame;
  }

  if (mimeType === "audio/wav" || mimeType === "audio/x-wav" || mimeType === "audio/wave") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WAVE"
    );
  }

  if (mimeType === "audio/mp4" || mimeType === "audio/x-m4a" || mimeType === "audio/m4a") {
    return buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
  }

  if (mimeType === "audio/aac") {
    // ADTS syncword 0xFFF or ftyp container
    const isAdts = buffer[0] === 0xff && (buffer[1] & 0xf0) === 0xf0;
    const isFtyp = buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
    return isAdts || isFtyp;
  }

  return false;
}

function getPngDimensions(buffer) {
  if (buffer.length < 24) return null;
  if (buffer.subarray(12, 16).toString("ascii") !== "IHDR") return null;
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function getJpegDimensions(buffer) {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset++;
      continue;
    }
    const marker = buffer[offset + 1];
    // SOF0 / SOF1 / SOF2 markers
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    if (marker === 0xd9 || marker === 0xda) break;
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2) break;
    offset += 2 + segmentLength;
  }
  return null;
}

function getPdfInfo(buffer) {
  const sample = buffer.subarray(0, Math.min(buffer.length, 256 * 1024)).toString("latin1");
  const versionMatch = sample.match(/^%PDF-(\d\.\d)/);
  const pageMatches = sample.match(/\/Type\s*\/Page\b(?!s)/g);
  return {
    pdfVersion: versionMatch ? versionMatch[1] : null,
    estimatedPages: pageMatches ? pageMatches.length : null,
    containsJavaScript: /\/JavaScript\b|\/JS\b/.test(sample),
    containsOpenAction: /\/OpenAction\b/.test(sample),
  };
}

export function validateAndInspectFile(file) {
  if (!file) return { provided: false };

  const { originalname, mimetype, size, buffer } = file;
  if (!ALLOWED_MIME_TYPES.has(mimetype)) {
    return {
      provided: true,
      valid: false,
      error: `Unsupported file type "${mimetype}". Allowed: PNG, JPG, JPEG, WEBP, PDF, TXT, MP3, WAV, M4A.`,
    };
  }

  if (size > MAX_UPLOAD_BYTES) {
    return {
      provided: true,
      valid: false,
      error: `File exceeds the maximum allowed size of ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.`,
    };
  }

  const signatureValid = checkMagicBytes(buffer, mimetype);
  if (!signatureValid) {
    return {
      provided: true,
      valid: false,
      error:
        "File content signature does not match its declared type. Upload rejected for security.",
    };
  }

  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const isAudio = isAudioMimeType(mimetype);
  const metadata = {
    signatureVerified: true,
    isImage: mimetype.startsWith("image/"),
    isPdf: mimetype === "application/pdf",
    isText: mimetype === "text/plain",
    isAudio,
  };
  const findings = [];
  const unknowns = [];
  let extractedText = "";
  let riskDelta = 0;

  if (mimetype === "image/png") {
    const dims = getPngDimensions(buffer);
    if (dims) metadata.dimensions = `${dims.width}×${dims.height}px`;
  } else if (mimetype === "image/jpeg") {
    const dims = getJpegDimensions(buffer);
    if (dims) metadata.dimensions = `${dims.width}×${dims.height}px`;
  } else if (mimetype === "application/pdf") {
    const pdfInfo = getPdfInfo(buffer);
    metadata.pdfVersion = pdfInfo.pdfVersion;
    metadata.estimatedPages = pdfInfo.estimatedPages;
    if (pdfInfo.containsJavaScript || pdfInfo.containsOpenAction) {
      riskDelta += 18;
      findings.push({
        id: "media-pdf-script",
        title: "Active PDF scripting or auto-action markers detected",
        category: "media",
        severity: "high",
        origin: "observed",
        summary:
          "The PDF contains /JavaScript, /JS, or /OpenAction keywords. Do not open it outside a sandboxed viewer.",
        evidence: `JavaScript: ${pdfInfo.containsJavaScript}, OpenAction: ${pdfInfo.containsOpenAction}`,
        sourceRef: null,
      });
    }
  } else if (mimetype === "text/plain") {
    extractedText = buffer.subarray(0, 12000).toString("utf8").trim();
    metadata.charCount = extractedText.length;
  }

  findings.push({
    id: "media-hash",
    title: "File signature verified and fingerprinted",
    category: "media",
    severity: "info",
    origin: "observed",
    summary:
      "File magic bytes matched its declared format in memory. The file was never written to disk or executed.",
    evidence: `${originalname} (${(size / 1024).toFixed(1)} KB) · SHA-256: ${sha256.slice(0, 16)}…`,
    sourceRef: null,
  });

  if (metadata.isImage) {
    unknowns.push(
      "Pixel-level tampering forensics (ELA, EXIF provenance, deepfake classifiers) and reverse image search are not connected in this build."
    );
  }
  if (metadata.isPdf) {
    unknowns.push(
      "Embedded PDF text extraction is performed only when Gemini multimodal analysis is active; otherwise inspect document text manually."
    );
  }
  if (metadata.isAudio) {
    unknowns.push(
      "VoiceGuard analyses spoken content and manipulation tactics only — it does NOT detect AI-generated or cloned voices."
    );
  }

  return {
    provided: true,
    valid: true,
    fileInfo: {
      originalName: String(originalname || "upload").slice(0, 160),
      mimeType: mimetype,
      sizeBytes: size,
      sha256,
      metadata,
    },
    extractedText,
    findings,
    unknowns,
    riskDelta,
  };
}
