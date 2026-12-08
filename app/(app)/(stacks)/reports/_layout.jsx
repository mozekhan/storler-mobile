import { Stack } from "expo-router";

export default function ReportLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="bi-detail" />
      <Stack.Screen name="ai-assistant" />
      <Stack.Screen name="sales" />
      <Stack.Screen name="inventory" />
      <Stack.Screen name="financial" />
      <Stack.Screen name="audit" />
      <Stack.Screen name="product-performance" />
      <Stack.Screen name="store-comparison" />
      <Stack.Screen name="user-performance" />
    </Stack>
  );
}
