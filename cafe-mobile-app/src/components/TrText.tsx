import React from 'react';
import { Text, TextProps } from 'react-native';
import { useAppTranslation, translateText } from '../i18n';

export interface TrTextProps extends TextProps {
  children?: React.ReactNode;
}

/**
 * Auto-translating Text Component
 * When given a string child, translates it automatically using the active app language.
 * Subscribes to language changes so it re-renders immediately when language is changed.
 */
export const TrText: React.FC<TrTextProps> = ({ children, ...props }) => {
  const { t } = useAppTranslation();

  if (typeof children === 'string') {
    return <Text {...props}>{t(children)}</Text>;
  }

  // If children is an array with strings, translate string parts
  if (Array.isArray(children)) {
    return (
      <Text {...props}>
        {children.map((child, index) =>
          typeof child === 'string' ? t(child) : child
        )}
      </Text>
    );
  }

  return <Text {...props}>{children}</Text>;
};

export default TrText;
