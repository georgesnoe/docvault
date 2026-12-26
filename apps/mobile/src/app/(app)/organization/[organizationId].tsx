import { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Surface } from 'heroui-native';
import { Typography } from '../../../components/typography';
import { apiDownloadFile, apiFetch, apiUploadFile } from '../../../utils/api';

type Folder = { id: string; name: string; parentId: string | null };
type DocumentItem = {
  id: string;
  name: string;
  mimeType: string | null;
  size: number;
  folderId: string | null;
  createdAt: string;
};

export default function OrganizationScreen() {
  const router = useRouter();
  const { organizationId } = useLocalSearchParams<{ organizationId: string }>();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [folderResponse, documentResponse] = await Promise.all([
          apiFetch(`/api/organizations/${organizationId}/folders`),
          apiFetch(`/api/organizations/${organizationId}/documents`),
        ]);
        const [folderResult, documentResult] = await Promise.all([
          folderResponse.json(),
          documentResponse.json(),
        ]);
        if (!folderResponse.ok || !documentResponse.ok)
          throw new Error(
            folderResult.error ??
              documentResult.error ??
              'Unable to load organization.',
          );
        if (active) {
          setFolders(folderResult.folders ?? []);
          setDocuments(documentResult.documents ?? []);
        }
      } catch (reason) {
        if (active)
          setError(reason instanceof Error ? reason.message : 'Network error.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [organizationId]);

  async function uploadDocument() {
    setBusyAction(true);
    setActionMessage('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/webp',
          'text/csv',
        ],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      if (file.size && file.size > 25 * 1024 * 1024) {
        throw new Error('Files must be 25 MB or smaller.');
      }
      const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
      const mimeType =
        file.mimeType ??
        {
          pdf: 'application/pdf',
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          png: 'image/png',
          webp: 'image/webp',
          csv: 'text/csv',
        }[extension] ??
        'application/octet-stream';
      const response = await apiUploadFile(
        `/api/organizations/${organizationId}/documents`,
        file.uri,
        mimeType,
      );
      const created = response.document as Omit<DocumentItem, 'createdAt'>;
      setDocuments((current) => [
        { ...created, createdAt: new Date().toISOString() },
        ...current,
      ]);
      setActionMessage(`${file.name} uploaded.`);
    } catch (reason) {
      setActionMessage(
        reason instanceof Error ? reason.message : 'Upload failed.',
      );
    } finally {
      setBusyAction(false);
    }
  }

  async function downloadDocument(item: DocumentItem) {
    setBusyAction(true);
    setActionMessage('');
    try {
      await apiDownloadFile(
        `/api/documents/${item.id}/download`,
        item.name,
        item.mimeType ?? 'application/octet-stream',
      );
      setActionMessage(`${item.name} is ready to share or save.`);
    } catch (reason) {
      setActionMessage(
        reason instanceof Error ? reason.message : 'Download failed.',
      );
    } finally {
      setBusyAction(false);
    }
  }

  return (
    <ScrollView
      className='flex-1 bg-neutral-100 dark:bg-neutral-950'
      contentContainerStyle={{ padding: 24, paddingTop: 60 }}
    >
      <Pressable onPress={() => router.back()}>
        <Typography
          type='body-sm'
          className='text-blue-700 dark:text-blue-400'
        >
          ‹ Workspaces
        </Typography>
      </Pressable>
      <Typography
        type='h2'
        weight='bold'
        className='mt-5'
      >
        Organization files
      </Typography>
      <Pressable
        disabled={busyAction}
        onPress={() => void uploadDocument()}
        className='mt-5 self-start rounded-xl bg-blue-700 px-4 py-3 disabled:opacity-50'
      >
        <Typography
          type='body-sm'
          weight='semibold'
          className='text-white'
        >
          {busyAction ? 'Please wait…' : 'Upload document'}
        </Typography>
      </Pressable>
      {actionMessage ? (
        <Typography
          type='body-sm'
          className='mt-3 text-slate-600 dark:text-neutral-300'
        >
          {actionMessage}
        </Typography>
      ) : null}
      {loading ? (
        <ActivityIndicator className='mt-8' />
      ) : error ? (
        <Typography
          type='body-sm'
          className='mt-6 text-red-600 dark:text-red-400'
        >
          {error}
        </Typography>
      ) : (
        <>
          <Surface className='mt-6 rounded-2xl bg-white dark:bg-neutral-900 p-5'>
            <Typography
              type='h3'
              weight='semibold'
            >
              Folders
            </Typography>
            {folders.length ? (
              folders.map((folder) => (
                <View
                  key={folder.id}
                  className='mt-4 flex-row items-center'
                >
                  <Typography
                    type='body'
                    className='text-blue-700 dark:text-blue-400'
                  >
                    ▰
                  </Typography>
                  <Typography
                    type='body'
                    className='ml-3'
                  >
                    {folder.name}
                  </Typography>
                </View>
              ))
            ) : (
              <Typography
                type='body-sm'
                color='muted'
                className='mt-3'
              >
                No folders.
              </Typography>
            )}
          </Surface>
          <Surface className='mt-5 rounded-2xl bg-white dark:bg-neutral-900 p-5'>
            <Typography
              type='h3'
              weight='semibold'
            >
              Documents
            </Typography>
            {documents.length ? (
              documents.map((document) => (
                <View
                  key={document.id}
                  className='mt-4 border-b border-neutral-100 dark:border-neutral-800 pb-3'
                >
                  <Typography
                    type='body'
                    weight='medium'
                  >
                    {document.name}
                  </Typography>
                  <Typography
                    type='body-sm'
                    color='muted'
                  >
                    {document.size.toLocaleString()} bytes ·{' '}
                    {document.mimeType ?? 'Unknown type'}
                  </Typography>
                  <Pressable
                    disabled={busyAction}
                    onPress={() => void downloadDocument(document)}
                    className='mt-2 self-start rounded-lg border border-blue-200 px-3 py-2 disabled:opacity-50'
                  >
                    <Typography
                      type='body-sm'
                      weight='semibold'
                      className='text-blue-700 dark:text-blue-400'
                    >
                      Download
                    </Typography>
                  </Pressable>
                </View>
              ))
            ) : (
              <Typography
                type='body-sm'
                color='muted'
                className='mt-3'
              >
                No documents.
              </Typography>
            )}
          </Surface>
        </>
      )}
    </ScrollView>
  );
}
