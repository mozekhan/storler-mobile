// app/(stacks)/transactions/_layout.jsx
import { Stack } from "expo-router";

export default function TransactionsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Transactions",
        }}
      />
      <Stack.Screen name="new" options={{ headerShown: false }} />
      
      <Stack.Screen
        name="[id]"
        options={{
          title: "Transaction Details",
        }}
      />
    </Stack>
  );
}
