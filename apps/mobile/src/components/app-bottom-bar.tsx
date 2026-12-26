import { Button } from 'heroui-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { Typography } from './typography';

export function AppBottomBar({ active, organizationId }: { active: 'workspaces' | 'files'; organizationId?: string }) {
  const router = useRouter();
  return (
    <View className='flex-row items-center justify-around border-t border-neutral-200 bg-white px-5 pb-2 pt-3 dark:border-neutral-800 dark:bg-neutral-900'>
      <Button variant='secondary' onPress={() => router.replace('/(app)/home')} className='min-w-28 items-center gap-1 py-1'>
        <Ionicons name='grid-outline' size={19} color={active === 'workspaces' ? '#244BE8' : '#737373'}/>
        <Typography type='body-sm' weight={active === 'workspaces' ? 'semibold' : 'medium'} className={active === 'workspaces' ? 'text-blue-600 dark:text-blue-400' : 'text-neutral-500 dark:text-neutral-400'}>Workspaces</Typography>
      </Button>
      <Button variant='secondary' isDisabled={!organizationId} onPress={() => organizationId && router.replace(`/(app)/organization/${organizationId}`)} className='min-w-28 items-center gap-1 py-1'>
        <Ionicons name='folder-open-outline' size={19} color={active === 'files' ? '#244BE8' : '#737373'}/>
        <Typography type='body-sm' weight={active === 'files' ? 'semibold' : 'medium'} className={active === 'files' ? 'text-blue-600 dark:text-blue-400' : 'text-neutral-500 dark:text-neutral-400'}>Files</Typography>
      </Button>
    </View>
  );
}
