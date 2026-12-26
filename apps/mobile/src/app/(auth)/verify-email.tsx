import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from 'expo-image';
import docvaultIcon from '../../../assets/images/docvault-icon.png';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Surface } from 'heroui-native';
import { Typography } from '../../components/typography';
import { authClient } from '../../utils/auth/client';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === 'string' ? params.email : '';
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const resend = async () => {
    if (!email) { setError('Adresse e-mail manquante. Revenez à l’inscription.'); return; }
    setLoading(true); setMessage(''); setError('');
    try {
      const result = await authClient.sendVerificationEmail({ email, callbackURL: '/workspace' });
      if (result.error) setError(result.error.message ?? 'Impossible d’envoyer le message.');
      else setMessage('Un nouveau lien vient d’être envoyé. Vérifiez votre boîte de réception et vos courriers indésirables.');
    } catch { setError('Une erreur réseau est survenue. Réessayez.'); }
    finally { setLoading(false); }
  };

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} className='flex-1 bg-neutral-100 dark:bg-neutral-950 px-4 py-10'>
      <View className='mb-7 items-center'>
        <Image source={docvaultIcon} contentFit='contain' className='h-16 w-16 dark:invert' accessibilityLabel='DocVault' alt='DocVault'/>
        <Typography type='h3' weight='bold' className='mt-3'>DocVault</Typography>
      </View>
      <Surface className='rounded-3xl bg-white p-6 shadow-sm dark:bg-neutral-900'>
        <Typography type='h2' weight='bold'>Vérifiez votre adresse e-mail</Typography>
        <Typography type='body' color='muted' className='mt-3'>Nous avons envoyé un lien de vérification à {email || 'votre adresse e-mail'}. Ouvrez-le pour activer votre compte DocVault avant de vous connecter.</Typography>
        <Button onPress={resend} isDisabled={loading || !email} className='mt-6 h-12 rounded-xl bg-[#244BE8]'><Typography weight='semibold' className='text-white'>{loading ? 'Envoi…' : 'Renvoyer le lien'}</Typography></Button>
        {message ? <Typography type='body-sm' className='mt-4 text-green-700 dark:text-green-400'>{message}</Typography> : null}
        {error ? <Typography type='body-sm' className='mt-4 text-red-600 dark:text-red-400'>{error}</Typography> : null}
        <View className='mt-6 items-center'><Pressable onPress={() => router.replace('/(auth)/login')}><Typography type='body-sm' weight='semibold' className='text-[#244BE8] dark:text-blue-400'>Retour à la connexion</Typography></Pressable></View>
      </Surface>
    </ScrollView>
  );
}
