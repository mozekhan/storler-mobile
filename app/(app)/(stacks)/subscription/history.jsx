// app/(app)/(stacks)/subscription/history.jsx
import React, { useState, useEffect } from "react";
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import CustomHeader from "../../../../components/ui/CustomHeader";
import api from "../../../../services/api";
import {
  Colors,
  Spacing,
  Typography,
  BorderRadius,
} from "../../../../constants/theme";

export default function SubscriptionHistoryScreen() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/subscriptions/history");
        setTransactions(res.data.data.transactions || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <View style={styles.container}>
      <CustomHeader title="Billing History" showBack />
      {loading ? (
        <View style={styles.centered}>
          <StorlerLoader />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(t) => t._id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.type}>{item.eventType}</Text>
                <Text style={styles.date}>
                  {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.amount}>
                {item.amount
                  ? `${item.currency} ${item.amount.toFixed(2)}`
                  : "—"}
              </Text>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyText}>No billing history yet</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray50 },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: Spacing["4xl"],
  },
  list: { padding: Spacing.md },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  type: { fontSize: Typography.sm, fontWeight: "600", color: Colors.gray900 },
  date: { fontSize: Typography.xs, color: Colors.gray500 },
  amount: { fontSize: Typography.sm, fontWeight: "600", color: Colors.gray900 },
  emptyText: { fontSize: Typography.sm, color: Colors.gray500 },
});
