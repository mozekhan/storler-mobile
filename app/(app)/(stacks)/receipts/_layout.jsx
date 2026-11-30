// app/(stacks)/receipts/_layout.jsx
import { Stack } from "expo-router";

export default function ReceiptsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Receipts",
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: "Receipt Details",
        }}
      />

      <Stack.Screen name="[id]/preview" />
    </Stack>
  );
}
