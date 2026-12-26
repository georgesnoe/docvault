import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Button, Checkbox, Input, Surface } from 'heroui-native';
import { Typography } from '../../components/typography';
import { authClient } from '../../utils/auth/client';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const LOGO_SOURCE = require('../../../assets/images/icon.png');

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMessage(null);
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setErrorMessage(
        'Veuillez saisir votre adresse e-mail et votre mot de passe.',
      );
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.signIn.email({
        email: trimmedEmail,
        password,
        rememberMe,
      });

      if (result.error) {
        setErrorMessage(
          result.error.message ??
            'Connexion impossible. Vérifiez vos identifiants.',
        );
        return;
      }

      router.replace('/');
    } catch {
      setErrorMessage('Une erreur réseau est survenue. Réessayez.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className='flex-1 bg-neutral-100 dark:bg-neutral-950'
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps='handled'
        showsVerticalScrollIndicator={false}
      >
        <View className='relative flex-1'>
          <View className='h-77.5 w-full items-center justify-center bg-[#2563EB] px-6 pt-12 pb-16'>
            <View className='mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-white/15'>
              <Image
                source={LOGO_SOURCE}
                contentFit='contain'
                className='h-12 w-12 rounded-xl'
                accessibilityLabel='DocVault Logo'
                alt='DocVault Logo'
              />
            </View>
            <Typography
              type='h2'
              align='center'
              weight='bold'
              className='text-white'
            >
              Sign in to your{'\n'}Account
            </Typography>
            <Typography
              type='body-sm'
              align='center'
              className='mt-2 text-white/85'
            >
              Enter your email and password to log in
            </Typography>
          </View>

          <View className='-mt-12 flex-1 px-4 pb-8'>
            <Surface className='rounded-3xl bg-white dark:bg-neutral-900 p-6 shadow-sm'>
              <View className='gap-4'>
                <Input
                  style={{ fontFamily: 'Figtree_400Regular' }}
                  value={email}
                  onChangeText={setEmail}
                  placeholder='name@company.com'
                  keyboardType='email-address'
                  autoCapitalize='none'
                  autoComplete='email'
                  textContentType='emailAddress'
                />

                <View className='relative justify-center'>
                  <Input
                    style={{ fontFamily: 'Figtree_400Regular' }}
                    value={password}
                    onChangeText={setPassword}
                    placeholder='••••••••'
                    secureTextEntry={!showPassword}
                    autoCapitalize='none'
                    autoComplete='password'
                    textContentType='password'
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={8}
                    accessibilityLabel={
                      showPassword
                        ? 'Masquer le mot de passe'
                        : 'Afficher le mot de passe'
                    }
                    className='absolute right-3.5 items-center justify-center'
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color='#737373'
                    />
                  </Pressable>
                </View>

                <View className='flex-row items-center justify-between pt-1'>
                  <Pressable
                    onPress={() => setRememberMe((prev) => !prev)}
                    className='flex-row items-center gap-2'
                  >
                    <Checkbox
                      isSelected={rememberMe}
                      onSelectedChange={setRememberMe}
                      aria-label='Remember me'
                    />
                    <Typography
                      type='body-sm'
                      color='muted'
                    >
                      Remember me
                    </Typography>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setErrorMessage(
                        'La réinitialisation du mot de passe est gérée par votre administrateur.',
                      );
                    }}
                  >
                    <Typography
                      type='body-sm'
                      weight='medium'
                      className='text-[#2563EB] dark:text-blue-400'
                    >
                      Forgot Password ?
                    </Typography>
                  </Pressable>
                </View>

                {errorMessage ? (
                  <Typography
                    type='body-sm'
                    className='text-red-600 dark:text-red-400'
                  >
                    {errorMessage}
                  </Typography>
                ) : null}

                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/(auth)/verify-email',
                      params: { email: email.trim() },
                    })
                  }
                  className='self-start'
                >
                  <Typography
                    type='body-sm'
                    weight='medium'
                    className='text-[#2563EB] dark:text-blue-400'
                  >
                    Renvoyer l’e-mail de vérification
                  </Typography>
                </Pressable>

                <Button
                  onPress={handleLogin}
                  isDisabled={loading}
                  className='mt-2 h-12 w-full rounded-xl bg-[#2563EB]'
                >
                  <Typography
                    type='body'
                    weight='semibold'
                    className='text-white'
                  >
                    {loading ? 'Logging in...' : 'Log In'}
                  </Typography>
                </Button>

                <View className='mt-3 flex-row items-center justify-center gap-1.5'>
                  <Typography
                    type='body-sm'
                    color='muted'
                  >
                    Don&apos;t have an account?
                  </Typography>
                  <Pressable onPress={() => router.push('/(auth)/sign-up')}>
                    <Typography
                      type='body-sm'
                      weight='semibold'
                      className='text-[#2563EB] dark:text-blue-400'
                    >
                      Sign Up
                    </Typography>
                  </Pressable>
                </View>
              </View>
            </Surface>
          </View>
        </View>
      </ScrollView>
      <StatusBar barStyle='auto' />
    </KeyboardAvoidingView>
  );
}
