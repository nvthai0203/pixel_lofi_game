/** Hands a file to the player. Returns whether it was downloaded rather than shared. */
export async function saveFile(file: File): Promise<boolean> {
  // On phones the share sheet can put it where it is needed, such as the photo library.
  const data = { files: [file] };
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.(data)) {
    try {
      await navigator.share(data);
      return false;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      // Not allowed here: download it instead.
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Some browsers start to read it only after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return true;
}
