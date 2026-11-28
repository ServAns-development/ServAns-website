const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

/** Generates a readable temporary password in the browser. */
export function generatePassword(length = 16): string {
  const values = new Uint32Array(length);
  globalThis.crypto.getRandomValues(values);
  let password = "";
  for (let index = 0; index < values.length; index += 1) {
    password += PASSWORD_ALPHABET[values[index] % PASSWORD_ALPHABET.length];
  }
  return password;
}
