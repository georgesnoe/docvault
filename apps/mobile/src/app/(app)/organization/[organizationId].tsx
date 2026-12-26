import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Surface, Typography } from 'heroui-native';
import { apiFetch } from '../../../utils/api';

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

  return (
    <ScrollView
      className='flex-1 bg-neutral-100'
      contentContainerStyle={{ padding: 24, paddingTop: 60 }}
    >
      <Pressable onPress={() => router.back()}>
        <Typography
          type='body-sm'
          className='text-blue-700'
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
      {loading ? (
        <ActivityIndicator className='mt-8' />
      ) : error ? (
        <Typography
          type='body-sm'
          className='mt-6 text-red-600'
        >
          {error}
        </Typography>
      ) : (
        <>
          <Surface className='mt-6 rounded-2xl bg-white p-5'>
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
                    className='text-blue-700'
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
          <Surface className='mt-5 rounded-2xl bg-white p-5'>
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
                  className='mt-4 border-b border-neutral-100 pb-3'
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
