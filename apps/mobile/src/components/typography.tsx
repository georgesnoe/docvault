import { Typography as HeroTypography } from 'heroui-native';
import type { ComponentProps } from 'react';

type TypographyProps = ComponentProps<typeof HeroTypography>;

export function Typography({ style, weight, type, ...props }: TypographyProps) {
  const fontFamily =
    weight === 'bold'
      ? 'Figtree_700Bold'
      : weight === 'semibold' || (type && type.startsWith('h'))
        ? 'Figtree_600SemiBold'
        : weight === 'medium'
          ? 'Figtree_500Medium'
          : 'Figtree_400Regular';

  return (
    <HeroTypography
      {...props}
      type={type}
      weight={weight}
      style={[{ fontFamily }, style]}
    />
  );
}
