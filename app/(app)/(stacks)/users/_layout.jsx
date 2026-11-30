// app/(app)/(stacks)/payments/_layout.jsx
import { Stack } from "expo-router";

export default function StaffLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="new" />
      <Stack.Screen name="[id]/detail" />
      <Stack.Screen name="[id]/edit" />
    </Stack>
  );
}
