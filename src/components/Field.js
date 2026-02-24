import React from "react";
import { View, Text, TextInput } from "react-native";
import { colors } from "../theme";

export default function Field({ label, value, onChangeText, placeholder, keyboardType = "default" }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        style={{
          backgroundColor: "#0f1016",
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 14,
          paddingVertical: 10,
          paddingHorizontal: 12,
          color: colors.text,
          fontSize: 16,
        }}
      />
    </View>
  );
}
