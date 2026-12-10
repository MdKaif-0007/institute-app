import { cssInterop } from 'nativewind';
import React from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { OfflineBanner } from './OfflineBanner';

cssInterop(SafeAreaView, { className: 'style' });

export function ScreenContainer({
  children,
  edges = ['top', 'left', 'right'],
  showOfflineBanner = true,
  keyboardAware = false,
  className = '',
  safeAreaClassName = 'bg-background',
}) {
  const content = (
    <View className={`flex-1 bg-background ${className}`}>
      {showOfflineBanner ? <OfflineBanner /> : null}
      {children}
    </View>
  );

  return (
    <SafeAreaView className={`flex-1 ${safeAreaClassName}`} edges={edges}>
      {keyboardAware ? (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 24}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}
