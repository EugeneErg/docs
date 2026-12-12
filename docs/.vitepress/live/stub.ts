// The PHP versions the site does not load: their loaders, wasm and extensions are left out of the build.
export function getPHPLoaderModule(): never {
  throw new Error('Only PHP 8.3 is part of this site.')
}

export function getIntlExtensionPath(): never {
  throw new Error('Only PHP 8.3 is part of this site.')
}

export async function jspi(): Promise<boolean> {
  return false
}
