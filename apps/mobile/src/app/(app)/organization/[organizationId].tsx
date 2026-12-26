import { useEffect, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import docvaultIcon from '../../../../assets/images/docvault-icon.png';
import { Button } from 'heroui-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography } from '../../../components/typography';
import { AppBottomBar } from '../../../components/app-bottom-bar';
import { apiDownloadFile, apiFetch, apiUploadFile } from '../../../utils/api';

type Folder = { id: string; name: string; parentId: string | null };
type DocumentItem = { id: string; name: string; mimeType: string | null; size: number; folderId: string | null; createdAt: string };

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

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
        const [folderResult, documentResult] = await Promise.all([folderResponse.json(), documentResponse.json()]);
        if (!folderResponse.ok || !documentResponse.ok) throw new Error(folderResult.error ?? documentResult.error ?? 'Unable to load organization.');
        if (active) { setFolders(folderResult.folders ?? []); setDocuments(documentResult.documents ?? []); }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Network error.');
      } finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [organizationId]);

  async function uploadDocument() {
    setBusyAction(true); setActionMessage('');
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/csv'], copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0];
      if (file.size && file.size > 25 * 1024 * 1024) throw new Error('Files must be 25 MB or smaller.');
      const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
      const mimeType = file.mimeType ?? ({ pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', csv: 'text/csv' }[extension] ?? 'application/octet-stream');
      const response = await apiUploadFile(`/api/organizations/${organizationId}/documents`, file.uri, mimeType);
      const created = response.document as Omit<DocumentItem, 'createdAt'>;
      setDocuments((current) => [{ ...created, createdAt: new Date().toISOString() }, ...current]);
      setActionMessage(`${file.name} uploaded.`);
    } catch (reason) {
      setActionMessage(reason instanceof Error ? reason.message : 'Upload failed.');
    } finally { setBusyAction(false); }
  }

  async function downloadDocument(item: DocumentItem) {
    setBusyAction(true); setActionMessage('');
    try {
      await apiDownloadFile(`/api/documents/${item.id}/download`, item.name, item.mimeType ?? 'application/octet-stream');
      setActionMessage(`${item.name} is ready to share or save.`);
    } catch (reason) {
      setActionMessage(reason instanceof Error ? reason.message : 'Download failed.');
    } finally { setBusyAction(false); }
  }

  const activeDocs = documents.length;

  return (
    <SafeAreaView edges={['top', 'bottom']} className='flex-1 bg-[#F5F7FC] dark:bg-neutral-950'>
      <ScrollView className='flex-1' contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28 }}>
        <View className='flex-row items-center justify-between'>
          <Pressable onPress={() => router.replace('/(app)/home')} className='flex-row items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900'>
            <Typography className='text-neutral-600 dark:text-neutral-300'>‹</Typography>
            <Typography type='body-sm' weight='semibold' className='text-neutral-700 dark:text-neutral-200'>Workspaces</Typography>
          </Pressable>
          <Image source={docvaultIcon} contentFit='contain' className='h-10 w-10 dark:invert' accessibilityLabel='DocVault' alt='DocVault'/>
        </View>

        <View className='mt-7'>
          <Typography type='body-sm' weight='semibold' className='uppercase tracking-widest text-blue-600 dark:text-blue-400'>Your workspace</Typography>
          <Typography type='h2' weight='bold' className='mt-2'>Documents & files</Typography>
          <Typography type='body-sm' color='muted' className='mt-1'>Everything your team has stored in one place.</Typography>
        </View>

        <View className='mt-6 flex-row gap-3'>
          <View className='flex-1 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900'>
            <Typography type='body-sm' color='muted'>Documents</Typography>
            <Typography type='h2' weight='bold' className='mt-2'>{activeDocs}</Typography>
          </View>
          <View className='flex-1 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900'>
            <Typography type='body-sm' color='muted'>Folders</Typography>
            <Typography type='h2' weight='bold' className='mt-2'>{folders.length}</Typography>
          </View>
        </View>

        <Button isDisabled={busyAction} onPress={() => void uploadDocument()} className='mt-5 h-12 w-full rounded-xl bg-[#244BE8]'><Typography weight='semibold' className='text-white'>{busyAction ? 'Please wait…' : '＋  Upload a document'}</Typography></Button>
        {actionMessage ? <View className='mt-3 rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40'><Typography type='body-sm' className='text-emerald-700 dark:text-emerald-300'>{actionMessage}</Typography></View> : null}

        {loading ? (
          <View className='mt-12 items-center'><ActivityIndicator size='large' color='#365CF5'/></View>
        ) : error ? (
          <View className='mt-6 rounded-2xl bg-red-50 p-4 dark:bg-red-950/30'><Typography type='body-sm' className='text-red-700 dark:text-red-300'>{error}</Typography></View>
        ) : (
          <>
            <View className='mt-8 flex-row items-center justify-between'><Typography type='h3' weight='bold'>Folders</Typography><Typography type='body-sm' color='muted'>{folders.length} total</Typography></View>
            {folders.length ? <View className='mt-3 gap-2'>{folders.map((folder) => <View key={folder.id} className='flex-row items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900'><View className='h-10 w-10 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/40'><Typography className='text-lg text-amber-600 dark:text-amber-300'>▰</Typography></View><Typography weight='medium' className='flex-1'>{folder.name}</Typography><Typography className='text-neutral-400'>›</Typography></View>)}</View> : <View className='mt-3 rounded-2xl border border-dashed border-neutral-300 p-5 dark:border-neutral-700'><Typography type='body-sm' color='muted'>No folders yet.</Typography></View>}

            <View className='mt-8 flex-row items-center justify-between'><Typography type='h3' weight='bold'>Recent documents</Typography><Typography type='body-sm' color='muted'>{documents.length} total</Typography></View>
            {documents.length ? <View className='mt-3 gap-2'>{documents.map((item) => <View key={item.id} className='rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900'><View className='flex-row items-center gap-3'><View className='h-11 w-11 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50'><Typography className='text-lg text-blue-600 dark:text-blue-300'>▤</Typography></View><View className='min-w-0 flex-1'><Typography weight='semibold' numberOfLines={1}>{item.name}</Typography><Typography type='body-sm' color='muted' className='mt-1'>{formatSize(item.size)} · {item.mimeType ?? 'Unknown type'}</Typography></View></View><Pressable disabled={busyAction} onPress={() => void downloadDocument(item)} className='mt-3 self-start rounded-xl bg-blue-50 px-4 py-2.5 dark:bg-blue-950/50'><Typography type='body-sm' weight='semibold' className='text-blue-700 dark:text-blue-300'>Download file</Typography></Pressable></View>)}</View> : <View className='mt-3 items-center rounded-3xl border border-dashed border-neutral-300 bg-white px-6 py-9 dark:border-neutral-700 dark:bg-neutral-900'><Typography className='text-2xl text-neutral-400'>▤</Typography><Typography weight='semibold' className='mt-3'>No documents yet</Typography><Typography type='body-sm' color='muted' className='mt-1 text-center'>Upload a file to see it here.</Typography></View>}
          </>
        )}
      </ScrollView>
      <AppBottomBar active='files' organizationId={organizationId}/>
    </SafeAreaView>
  );
}
