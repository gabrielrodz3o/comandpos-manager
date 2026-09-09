import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { logger } from './logger';
import { isoDate } from './dates';
import { buildCsv, csvFileName, type CsvPayload } from './csv';

/** Genera el CSV en caché y abre el share sheet (Excel, Mail, Drive, etc.). */
export const exportAndShareCsv = async (payload: CsvPayload): Promise<void> => {
  try {
    logger.info('[csv]', 'generating', payload.title);
    const file = new File(Paths.cache, csvFileName(payload.title, isoDate(new Date())));
    if (file.exists) file.delete();
    file.create();
    file.write(buildCsv(payload));
    logger.info('[csv]', 'generated at', file.uri);

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        mimeType: 'text/csv',
        dialogTitle: payload.title,
        UTI: 'public.comma-separated-values-text',
      });
    }
  } catch (e) {
    logger.error('[csv]', e);
    throw e;
  }
};
