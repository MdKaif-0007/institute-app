import React from 'react';
import { Controller } from 'react-hook-form';
import { Text, TextInput, View } from 'react-native';
import { COLORS } from '../theme/tokens';

export function FormField({
  control,
  name,
  label,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  helperText,
  multiline = false,
  editable = true,
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View className="mb-3.5">
          {label ? (
            <Text className="mb-1.5 text-[14px] font-bold text-textPrimary">{label}</Text>
          ) : null}
          <TextInput
            value={value === undefined || value === null ? '' : String(value)}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholder={placeholder}
            placeholderTextColor={COLORS.textDisabled}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            multiline={multiline}
            editable={editable}
            accessibilityLabel={label || name}
            style={multiline ? { textAlignVertical: 'top' } : undefined}
            className={`rounded-xl border-2 px-3.5 py-2.5 text-[16px] font-medium ${
              multiline ? 'min-h-[88px]' : 'min-h-[50px]'
            } ${
              error
                ? 'border-danger bg-dangerTint text-textPrimary'
                : editable
                ? 'border-border bg-surface text-textPrimary'
                : 'border-border bg-surface text-textDisabled'
            }`}
          />
          {error ? (
            <Text className="mt-1 text-[12px] font-bold text-dangerPressed">
              {error.message}
            </Text>
          ) : helperText ? (
            <Text className="mt-1 text-[12px] font-medium text-textSecondary">
              {helperText}
            </Text>
          ) : null}
        </View>
      )}
    />
  );
}
