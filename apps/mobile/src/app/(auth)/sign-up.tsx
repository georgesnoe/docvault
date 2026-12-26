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
import { Button, Input, Surface } from 'heroui-native';
import { Typography } from '../../components/typography';
import { authClient } from '../../utils/auth/client';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const LOGO_SOURCE = require('../../../assets/images/icon.png');

export default function SignUpScreen() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignUp = async () => {
    setErrorMessage(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      setErrorMessage('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Les mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.signUp.email({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });

      if (result.error) {
        setErrorMessage(
          result.error.message ?? 'Inscription impossible. Réessayez.',
        );
        return;
      }

      router.replace({
        pathname: '/(auth)/verify-email',
        params: { email: trimmedEmail },
      });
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
              Create your{'\n'}Account
            </Typography>
            <Typography
              type='body-sm'
              align='center'
              className='mt-2 text-white/85'
            >
              Enter your details to register your workspace account
            </Typography>
          </View>

          <View className='-mt-12 flex-1 px-4 pb-8'>
            <Surface className='rounded-3xl bg-white dark:bg-neutral-900 p-6 shadow-sm'>
              <View className='gap-4'>
                <Input
                  style={{ fontFamily: 'Figtree_400Regular' }}
                  value={name}
                  onChangeText={setName}
                  placeholder='Full name'
                  autoCapitalize='words'
                  autoComplete='name'
                  textContentType='name'
                />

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
                    placeholder='Password'
                    secureTextEntry={!showPassword}
                    autoCapitalize='none'
                    autoComplete='new-password'
                    textContentType='newPassword'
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

                <View className='relative justify-center'>
                  <Input
                    style={{ fontFamily: 'Figtree_400Regular' }}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder='Confirm password'
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize='none'
                    autoComplete='new-password'
                    textContentType='newPassword'
                  />
                  <Pressable
                    onPress={() => setShowConfirmPassword((prev) => !prev)}
                    hitSlop={8}
                    accessibilityLabel={
                      showConfirmPassword
                        ? 'Masquer la confirmation'
                        : 'Afficher la confirmation'
                    }
                    className='absolute right-3.5 items-center justify-center'
                  >
                    <Ionicons
                      name={
                        showConfirmPassword ? 'eye-off-outline' : 'eye-outline'
                      }
                      size={20}
                      color='#737373'
                    />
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

                <Button
                  onPress={handleSignUp}
                  isDisabled={loading}
                  className='mt-2 h-12 w-full rounded-xl bg-[#2563EB]'
                >
                  <Typography
                    type='body'
                    weight='semibold'
                    className='text-white'
                  >
                    {loading ? 'Creating account...' : 'Sign Up'}
                  </Typography>
                </Button>

                <View className='mt-3 flex-row items-center justify-center gap-1.5'>
                  <Typography
                    type='body-sm'
                    color='muted'
                  >
                    Already have an account?
                  </Typography>
                  <Pressable onPress={() => router.replace('/(auth)/login')}>
                    <Typography
                      type='body-sm'
                      weight='semibold'
                      className='text-[#2563EB] dark:text-blue-400'
                    >
                      Log In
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
