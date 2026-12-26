import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { authClient } from '../utils/auth/client';

export default function Index() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <View className='flex-1 items-center justify-center bg-white dark:bg-neutral-950'>
        <ActivityIndicator size='large' />
      </View>
    );
  }

  return <Redirect href={session ? '/(app)/home' : '/(auth)/login'} />;
}
