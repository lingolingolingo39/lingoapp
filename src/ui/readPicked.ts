import type { DocumentPickerAsset } from 'expo-document-picker';
import { File as FsFile } from 'expo-file-system';

/** Reads the text of a file chosen with the document picker (phone and browser). */
export async function readPickedText(asset: DocumentPickerAsset): Promise<string> {
  if (asset.file) return asset.file.text(); // browser
  return new FsFile(asset.uri).text();
}
