
import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

export const C = {
  navy: '#14251A',
  blue: '#035600',
  orange: '#035600',
  bg: '#F5F7F5',
  muted: '#748078',
  line: '#E5EAE5',
  green: '#167A36',
  red: '#C43D3D',
  white: '#FFFFFF',
};

type PageProps = {
  children: React.ReactNode;
  scrollRef?: (ref: ScrollView | null) => void;
};

export function Page({ children, scrollRef }: PageProps) {
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Heading({
  children,
  sub,
}: {
  children: string;
  sub?: string;
}) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={s.heading}>{children}</Text>
      {sub ? <Text style={s.sub}>{sub}</Text> : null}
    </View>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  secureTextEntry,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: any;
  multiline?: boolean;
  secureTextEntry?: boolean;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor="#9AA49D"
        keyboardType={keyboardType}
        inputMode={
          keyboardType === 'decimal-pad'
            ? 'decimal'
            : keyboardType === 'numeric'
              ? 'numeric'
              : undefined
        }
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        style={[
          s.input,
          multiline && { height: 90, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}

export function Btn({
  title,
  onPress,
  secondary,
  disabled,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      activeOpacity={0.78}
      style={[s.btn, secondary && s.secondary, disabled && { opacity: 0.45 }]}
    >
      <Text style={[s.btnText, secondary && { color: C.blue }]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Pill({
  text,
  color = C.blue,
}: {
  text: string;
  color?: string;
}) {
  return (
    <View
      style={{
        backgroundColor: color + '14',
        paddingHorizontal: 11,
        paddingVertical: 6,
        borderRadius: 30,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color, fontSize: 12, fontWeight: '700' }}>
        {text}
      </Text>
    </View>
  );
}

export function Loading() {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: C.bg,
      }}
    >
      <ActivityIndicator color={C.blue} />
      <Text style={{ color: C.muted, marginTop: 10 }}>
        Loading PlaceMate…
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  heading: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
    color: C.navy,
  },
  sub: {
    fontSize: 14,
    color: C.muted,
    marginTop: 6,
    lineHeight: 20,
  },
  label: {
    fontWeight: '700',
    fontSize: 13,
    color: C.navy,
    marginBottom: 7,
  },
  input: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 16,
    color: C.navy,
  },
  btn: {
    backgroundColor: C.blue,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  secondary: {
    backgroundColor: '#EAF2E9',
  },
  btnText: {
    color: C.white,
    fontWeight: '700',
    fontSize: 15,
  },
  card: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: '#EDF0ED',
    borderRadius: 21,
    padding: 17,
    marginBottom: 13,
    shadowColor: '#14251A',
    shadowOpacity: 0.035,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
});
