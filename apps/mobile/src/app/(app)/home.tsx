import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Surface } from 'heroui-native';
import { Typography } from '../../components/typography';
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
        if (!response.ok)
          throw new Error(result.error ?? 'Unable to load workspaces.');
        if (active) setOrganizations(result.organizations ?? []);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(reason instanceof Error ? reason.message : 'Network error.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    await authClient.signOut();
    router.replace('/(auth)/login');
  }

  return (
    <ScrollView
      className='flex-1 bg-neutral-100 dark:bg-neutral-950'
      contentContainerStyle={{ padding: 24, paddingTop: 64 }}
    >
      <View className='flex-row items-center justify-between'>
        <View>
          <Typography
            type='h2'
            weight='bold'
          >
            DocVault
          </Typography>
          <Typography
            type='body-sm'
            color='muted'
          >
            Your workspaces
          </Typography>
        </View>
        <Pressable onPress={logout}>
          <Typography
            type='body-sm'
            className='text-blue-700 dark:text-blue-400'
          >
            Sign out
          </Typography>
        </Pressable>
      </View>
      <Surface className='mt-8 rounded-2xl bg-white dark:bg-neutral-900 p-5'>
        <Typography
          type='h3'
          weight='semibold'
        >
          Welcome, {session?.user.name ?? 'there'}
        </Typography>
        <Typography
          type='body-sm'
          color='muted'
          className='mt-1'
        >
          Choose an organization to continue.
        </Typography>
        {loading ? (
          <ActivityIndicator className='mt-6' />
        ) : error ? (
          <Typography
            type='body-sm'
            className='mt-5 text-red-600 dark:text-red-400'
          >
            {error}
          </Typography>
        ) : organizations.length ? (
          organizations.map((organization) => (
            <Pressable
              key={organization.id}
              onPress={() =>
                router.push(`/(app)/organization/${organization.id}`)
              }
              className='mt-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 p-4'
            >
              <Typography
                type='body'
                weight='semibold'
              >
                {organization.name}
              </Typography>
              <Typography
                type='body-sm'
                color='muted'
                className='capitalize'
              >
                {organization.role}
              </Typography>
            </Pressable>
          ))
        ) : (
          <Typography
            type='body-sm'
            color='muted'
            className='mt-5'
          >
            No organizations yet. Create one on the web app to get started.
          </Typography>
        )}
      </Surface>
    </ScrollView>
  );
}
