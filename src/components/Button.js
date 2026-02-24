import React from "react";
import { Pressable, Text } from "react-native";
import { colors } from "../theme";

export default function Button({ title, onPress, variant = "primary", disabled = false, style }) {
  const bg =
    variant === "primary" ? colors.primary :
    variant === "success" ? colors.success :
    variant === "danger" ? colors.danger :
    colors.card;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          paddingVertical: 12,
          paddingHorizontal: 14,
          borderRadius: 14,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "600" }}>{title}</Text>
    </Pressable>
  );
}
