const bytes = value => new TextEncoder().encode(value);
export const random = () => crypto.randomUUID().replaceAll('-', '');
export const hash = async value => new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(value)));
export const hex = data => Array.from(data, n => n.toString(16).padStart(2,'0')).join('');

export async function passwordDigest(password, salt) {
  // Workers limits PBKDF2 iterations per call. Chain six independent salted rounds.
  let material = bytes(password);
  for (let i=0; i<6; i++) {
    const key = await crypto.subtle.importKey('raw', material, 'PBKDF2', false, ['deriveBits']);
    material = await crypto.subtle.deriveBits({
      name:'PBKDF2', hash:'SHA-256', salt:bytes(salt+'-'+i), iterations:100000
    }, key, 256);
  }
  return hex(new Uint8Array(material));
}
