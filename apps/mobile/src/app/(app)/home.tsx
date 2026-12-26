import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import docvaultIcon from '../../../assets/images/docvault-icon.png';
import { Button, Surface } from 'heroui-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Typography } from '../../components/typography';
import { AppBottomBar } from '../../components/app-bottom-bar';
import { authClient } from '../../utils/auth/client';
import { apiFetch } from '../../utils/api';

type Organization = { id: string; name: string; role: string };

export default function HomeScreen() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch('/api/organizations')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? 'Unable to load workspaces.');
        if (active) setOrganizations(result.organizations ?? []);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Network error.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function logout() {
    await authClient.signOut();
    router.replace('/(auth)/login');
  }

  const totalWorkspaces = organizations.length;
  const firstName = session?.user.name?.trim().split(/\s+/)[0] ?? 'there';

  return (
    <SafeAreaView edges={['top', 'bottom']} className='flex-1 bg-[#F5F7FC] dark:bg-neutral-950'>
      <ScrollView className='flex-1' contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28 }}>
        <View className='flex-row items-center justify-between'>
          <View className='flex-row items-center gap-3'>
            <Image source={docvaultIcon} contentFit='contain' className='h-11 w-11 dark:invert' accessibilityLabel='DocVault' alt='DocVault'/>
            <View>
              <Typography weight='bold' className='text-lg tracking-tight'>DocVault</Typography>
              <Typography type='body-sm' color='muted'>Your secure workspace</Typography>
            </View>
          </View>
          <Button size='sm' variant='secondary' onPress={logout}><Typography type='body-sm' weight='semibold'>Sign out</Typography></Button>
        </View>

        <Surface className='mt-7 overflow-hidden rounded-[28px] bg-[#172554] p-6'>
          <Typography type='body-sm' weight='semibold' className='text-blue-100'>YOUR WORKSPACE</Typography>
          <Typography type='h2' weight='bold' className='mt-2 text-white'>Good morning, {firstName}.</Typography>
          <Typography type='body-sm' className='mt-2 leading-5 text-blue-100'>Everything your team needs to keep important files organized and within reach.</Typography>
          <View className='mt-6 flex-row gap-3'>
            <View className='rounded-2xl bg-white/15 px-4 py-3'>
              <Typography type='h3' weight='bold' className='text-white'>{totalWorkspaces}</Typography>
              <Typography type='body-sm' className='text-blue-100'>Workspaces</Typography>
            </View>
            <View className='rounded-2xl bg-white/15 px-4 py-3'>
              <Typography type='h3' weight='bold' className='text-white'>Secure</Typography>
              <Typography type='body-sm' className='text-blue-100'>By design</Typography>
            </View>
          </View>
        </Surface>

        <View className='mt-8 flex-row items-end justify-between'>
          <View>
            <Typography type='h3' weight='bold'>Your workspaces</Typography>
            <Typography type='body-sm' color='muted' className='mt-1'>Pick up where your team left off.</Typography>
          </View>
          <Typography type='body-sm' weight='semibold' className='text-blue-600 dark:text-blue-400'>{totalWorkspaces} total</Typography>
        </View>

        {loading ? (
          <View className='mt-12 items-center'><ActivityIndicator size='large' color='#365CF5'/><Typography type='body-sm' color='muted' className='mt-3'>Loading your spaces…</Typography></View>
        ) : error ? (
          <View className='mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30'><Typography type='body-sm' className='text-red-700 dark:text-red-300'>{error}</Typography></View>
        ) : organizations.length ? (
          <View className='mt-4 gap-3'>
            {organizations.map((organization, index) => (
              <Pressable key={organization.id} onPress={() => router.push(`/(app)/organization/${organization.id}`)} className='rounded-2xl border border-neutral-200 bg-white p-4 active:scale-[.99] dark:border-neutral-800 dark:bg-neutral-900'>
                <View className='flex-row items-center gap-3'>
                  <View className={`h-12 w-12 items-center justify-center rounded-2xl ${index % 2 === 0 ? 'bg-indigo-50 dark:bg-indigo-950/50' : 'bg-emerald-50 dark:bg-emerald-950/40'}`}>
                    <Typography className={index % 2 === 0 ? 'text-xl text-indigo-600 dark:text-indigo-300' : 'text-xl text-emerald-600 dark:text-emerald-300'}>▦</Typography>
                  </View>
                  <View className='min-w-0 flex-1'>
                    <Typography weight='semibold' className='text-[15px]'>{organization.name}</Typography>
                    <Typography type='body-sm' color='muted' className='mt-1 capitalize'>{organization.role}</Typography>
                  </View>
                  <Typography className='text-xl text-neutral-400'>›</Typography>
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <View className='mt-5 items-center rounded-3xl border border-dashed border-neutral-300 bg-white px-6 py-10 dark:border-neutral-700 dark:bg-neutral-900'>
            <View className='h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50'><Typography className='text-2xl text-blue-600 dark:text-blue-300'>▦</Typography></View>
            <Typography weight='semibold' className='mt-4'>No workspace yet</Typography>
            <Typography type='body-sm' color='muted' className='mt-2 text-center leading-5'>Create your first workspace on the web app, then it will appear here.</Typography>
          </View>
        )}
      </ScrollView>
      <AppBottomBar active='workspaces' organizationId={organizations[0]?.id}/>
    </SafeAreaView>
  );
}
