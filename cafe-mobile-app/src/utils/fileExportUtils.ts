import { Platform, Share } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ExportFileResult {
  success: boolean;
  fileUri?: string;
  savedToStorage?: boolean;
  error?: string;
}

const ANDROID_DIR_STORAGE_KEY = '@cafe_android_download_dir_uri_v1';

/**
 * Downloads or shares a CSV/Excel file across Web, Android, and iOS.
 * - On Web: Direct browser download as a blob.
 * - On Android: Directly downloads and saves into the device's "Downloads" folder (via StorageAccessFramework),
 *   with an optional prompt to share via WhatsApp/Email.
 * - On iOS: Saves to app's Documents folder (accessible via iOS Files app) and opens native "Save to Files" / Share sheet.
 */
export async function downloadOrShareCsv(
  fileName: string,
  csvContent: string,
  dialogTitle?: string
): Promise<ExportFileResult> {
  const safeName = fileName.endsWith('.csv') ? fileName : `${fileName}.csv`;

  // 1. Web Platform
  if (Platform.OS === 'web') {
    try {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return { success: true, savedToStorage: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to download CSV on web' };
    }
  }

  // 2. Android Platform: Direct Download to device "Downloads" folder
  if (Platform.OS === 'android') {
    let savedToDownloads = false;
    let savedFileUri = '';

    try {
      const saf = FileSystem.StorageAccessFramework;
      if (saf) {
        let directoryUri: string | null = null;
        try {
          directoryUri = await AsyncStorage.getItem(ANDROID_DIR_STORAGE_KEY);
        } catch {}

        // If not remembered or previously cleared, prompt user to select/confirm the Downloads folder
        if (!directoryUri) {
          const initialUri = saf.getUriForDirectoryInRoot('Download');
          const permission = await saf.requestDirectoryPermissionsAsync(initialUri);
          if (permission.granted && permission.directoryUri) {
            directoryUri = permission.directoryUri;
            await AsyncStorage.setItem(ANDROID_DIR_STORAGE_KEY, directoryUri).catch(() => {});
          }
        }

        if (directoryUri) {
          try {
            const createdFileUri = await saf.createFileAsync(directoryUri, safeName, 'text/csv');
            await saf.writeAsStringAsync(createdFileUri, csvContent, {
              encoding: FileSystem.EncodingType.UTF8,
            });
            savedToDownloads = true;
            savedFileUri = createdFileUri;
          } catch (writeErr: any) {
            // If the remembered directory is stale/revoked, clear it and try once more with user prompt
            await AsyncStorage.removeItem(ANDROID_DIR_STORAGE_KEY).catch(() => {});
            const initialUri = saf.getUriForDirectoryInRoot('Download');
            const permission = await saf.requestDirectoryPermissionsAsync(initialUri);
            if (permission.granted && permission.directoryUri) {
              await AsyncStorage.setItem(ANDROID_DIR_STORAGE_KEY, permission.directoryUri).catch(() => {});
              const retryUri = await saf.createFileAsync(permission.directoryUri, safeName, 'text/csv');
              await saf.writeAsStringAsync(retryUri, csvContent, {
                encoding: FileSystem.EncodingType.UTF8,
              });
              savedToDownloads = true;
              savedFileUri = retryUri;
            }
          }
        }
      }
    } catch (safErr) {
      console.warn('Android SAF direct download error, falling back:', safErr);
    }

    // Always also maintain a copy in cache/document directory so sharing is immediately possible
    let fallbackUri = '';
    try {
      const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
      if (baseDir) {
        fallbackUri = `${baseDir}${safeName}`;
        await FileSystem.writeAsStringAsync(fallbackUri, csvContent, {
          encoding: FileSystem.EncodingType.UTF8,
        });
      }
    } catch {}

    if (savedToDownloads) {
      // Directly downloaded into Android's Downloads folder without any blocking popup
      return { success: true, fileUri: savedFileUri, savedToStorage: true };
    }

    // If SAF was cancelled by user, fallback to native share sheet
    if (fallbackUri) {
      try {
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(fallbackUri, {
            mimeType: 'text/csv',
            dialogTitle: dialogTitle || `Save / Share ${safeName}`,
          });
          return { success: true, fileUri: fallbackUri };
        }
        await Share.share({ url: fallbackUri, title: safeName, message: `Exported ${safeName}` });
        return { success: true, fileUri: fallbackUri };
      } catch (err: any) {
        if (err?.message?.includes?.('cancel') || err?.message?.includes?.('dismissed')) {
          return { success: true };
        }
      }
    }

    return { success: false, error: 'Could not save file to device storage' };
  }

  // 3. iOS Platform: Save to App Documents and open native "Save to Files" / Share sheet
  try {
    const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
    if (!baseDir) {
      throw new Error('Local file storage is unavailable on iOS');
    }

    const fileUri = `${baseDir}${safeName}`;
    await FileSystem.writeAsStringAsync(fileUri, csvContent, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      // Do NOT pass conflicting UTI on iOS; passing mimeType text/csv with .csv filename works natively
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: dialogTitle || `Save / Share ${safeName}`,
      });
      return { success: true, fileUri, savedToStorage: true };
    }

    // Fallback using React Native Share on iOS
    await Share.share({
      url: fileUri,
      title: safeName,
    });
    return { success: true, fileUri, savedToStorage: true };
  } catch (err: any) {
    if (err?.message?.includes?.('cancel') || err?.message?.includes?.('dismissed')) {
      return { success: true };
    }
    return { success: false, error: err?.message || 'Failed to download or share file on iOS' };
  }
}
