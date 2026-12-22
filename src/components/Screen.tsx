import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { IconButton } from './ui';
import { T } from './ui';

export function Screen({ children, scroll = true, onBack, title, right, style, bottom }: {
  children: React.ReactNode; scroll?: boolean; onBack?: () => void; title?: string; right?: React.ReactNode; style?: StyleProp<ViewStyle>; bottom?: React.ReactNode;
}) {
  const { p } = useTheme();
  const ins = useSafeAreaInsets();
  const header = onBack || title || right ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingBottom: 8, minHeight: 52 }}>
      {onBack ? <IconButton icon="back" label="Back" onPress={onBack} /> : null}
      {title ? <T kind="title" style={{ flex: 1 }}>{title}</T> : <View style={{ flex: 1 }} />}
      {right}
    </View>
  ) : null;
  const body = scroll ? (
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[{ paddingHorizontal: 20, paddingTop: ins.top + 10, paddingBottom: 28, flexGrow: 1 }, style]}>
      {header}
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, paddingHorizontal: 20, paddingTop: ins.top + 10 }, style]}>{header}{children}</View>
  );
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: p.ground }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {body}
      {bottom ? <View style={{ paddingHorizontal: 20, paddingBottom: ins.bottom + 14, paddingTop: 10 }}>{bottom}</View> : <View style={{ height: ins.bottom }} />}
    </KeyboardAvoidingView>
  );
}
