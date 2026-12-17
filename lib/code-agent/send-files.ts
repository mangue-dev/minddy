import { attachmentFileUrl } from "@/lib/resource-links";
import type { AttachmentInput, ResourceInput } from "@/lib/types";
import type { CodeSendAttachment } from "./desktop";

/**
 * The files of a code agent message (MIN-1203). The composer uploads them to
 * the person's own chat storage, as Numo's does, so the conversation shows
 * them wherever it is read; their bytes are then read back here and handed to
 * the desktop, which gives them to the CLI on this computer.
 */

/** The files among a composer's resources: the chat takes no link nor page. */
export function codeMessageFiles(resources: readonly ResourceInput[] | undefined): AttachmentInput[] {
  return (resources ?? []).flatMap((resource) => resource.kind === "link" || resource.kind === "page" ? [] : [{
    storage_path: resource.storage_path,
    file_name: resource.file_name,
    mime_type: resource.mime_type,
    size_bytes: resource.size_bytes,
  }]);
}

/** Reads the files back from storage for the desktop. Throws when one cannot be read. */
export async function codeSendAttachments(files: readonly AttachmentInput[]): Promise<CodeSendAttachment[]> {
  return Promise.all(files.map(async (file) => {
    const response = await fetch(attachmentFileUrl(file.storage_path, true), { credentials: "same-origin" });
    if (!response.ok) throw new Error(`${file.file_name}: HTTP ${response.status}`);
    return {
      storage_path: file.storage_path,
      file_name: file.file_name,
      mime_type: file.mime_type || "application/octet-stream",
      data: new Uint8Array(await response.arrayBuffer()),
    };
  }));
}
