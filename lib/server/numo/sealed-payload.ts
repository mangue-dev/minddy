/**
 * The leading bytes of a format-3 sealed envelope as the database stores it
 * (`EncryptedStore.encrypt` serializes `format` first). A history row whose
 * content starts with them is a candidate for the refetch-and-open path; the
 * authoritative checks (key version, binding, row shape) stay in the codecs.
 */
const SEALED_PREFIX = '{"format":3,';

export function isSealedPayload(content: unknown): content is string {
  return typeof content === "string" && content.startsWith(SEALED_PREFIX);
}
