// Frente 07 · o cofre do Hoje junto: os tokens do Homya cifrados (AES-GCM, 256 bits) antes de ir para privado.homya_ligacao.
// A chave vem do segredo HOMYA_HOJE_CHAVE, se existir; senão é derivada (HKDF) da chave de serviço do projeto, que só as funções
// têm. Trocar a chave de serviço só faz a pessoa entrar com o Homya de novo (a ligação continua no Homya).

export type Guardado = { r: string | null; a: string; exp: number };

let chave: Promise<CryptoKey> | null = null;
function aChave() {
  return (chave ??= (async () => {
    const base = Deno.env.get('HOMYA_HOJE_CHAVE') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (base.length < 20) throw new Error('sem chave para o cofre');
    const bruta = await crypto.subtle.importKey('raw', new TextEncoder().encode(base), 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt: new TextEncoder().encode('nivo-homya-hoje'), info: new TextEncoder().encode('v1') },
      bruta, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
    );
  })());
}
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const deB64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function cifrar(g: Guardado): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aChave(), new TextEncoder().encode(JSON.stringify(g))));
  return `v1.${b64(iv)}.${b64(c)}`;
}

export async function decifrar(s: string): Promise<Guardado | null> {
  try {
    const [v, iv, c] = s.split('.');
    if (v !== 'v1') return null;
    const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(iv) }, await aChave(), deB64(c));
    return JSON.parse(new TextDecoder().decode(p)) as Guardado;
  } catch {
    return null;
  }
}
