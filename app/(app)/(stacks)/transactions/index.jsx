// // app/(stacks)/transactions/index.jsx
// import React, { useState, useEffect, useCallback, useRef } from "react";
// import {
//   View,
//   Text,
//   FlatList,
//   TouchableOpacity,
//   TextInput,
//   ActivityIndicator,
//   Alert,
//   RefreshControl,
//   StyleSheet,
//   Modal,
//   ScrollView,
//   Pressable,
// } from "react-native";
// import { useRouter } from "expo-router";
// import {
//   Search,
//   Filter,
//   Eye,
//   Calendar,
//   X,
//   ChevronDown,
//   RefreshCw,
//   Clock,
//   Tag,
//   User,
//   Store,
//   Check,
// } from "lucide-react-native";
// import DateTimePicker from "@react-native-community/datetimepicker";
// import TransactionService from "../../../../services/transactionService";
// import AuthService from "../../../../services/authService";
// import StoreService from "../../../../services/storeService";
// import { formatCurrency, formatDate, formatDateShort } from "../../../../utils/formatters";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
//   Shadows,
// } from "../../../../constants/theme";
// import CustomHeader from "../../../../components/ui/CustomHeader";
// // ✅ Round 10 #14: shared map (constants/statusColors.js). Do not redeclare.
// import { STATUS_COLORS, TRANSACTION_STATUSES as SHARED_STATUSES } from '../../../../constants/statusColors';

// const TRANSACTION_STATUSES = SHARED_STATUSES;


// const PAYMENT_METHODS = [
//   { value: "CASH", label: "Cash" },
//   { value: "CARD", label: "Card" },
//   { value: "TRANSFER", label: "Bank Transfer" },
//   { value: "CREDIT", label: "Credit" },
//   { value: "MOBILE_MONEY", label: "Mobile Money" },
// ];

// const SORT_OPTIONS = [
//   { value: "createdAt_desc", label: "Newest First" },
//   { value: "createdAt_asc", label: "Oldest First" },
//   { value: "totalAmount_desc", label: "Highest Amount" },
//   { value: "totalAmount_asc", label: "Lowest Amount" },
// ];

// const DEFAULT_DATE_RANGE = { startDate: null, endDate: null };
// const DEFAULT_SORT = "createdAt_desc";
// const DEFAULT_FILTERS = {
//   selectedStatus: [],
//   selectedPaymentMethods: [],
//   sortBy: DEFAULT_SORT,
//   dateRange: DEFAULT_DATE_RANGE,
//   minAmount: "",
//   maxAmount: "",
// };

// const sanitizeAmountInput = (text) => {
//   const cleaned = text.replace(/[^0-9.]/g, "");
//   const firstDot = cleaned.indexOf(".");
//   if (firstDot === -1) return cleaned;
//   return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
// };

// export default function Transactions() {
//   const router = useRouter();

//   // User and store state
//   const [user, setUser] = useState(null);
//   const [stores, setStores] = useState([]);
//   const [selectedStoreId, setSelectedStoreId] = useState("");
//   const [showStoreModal, setShowStoreModal] = useState(false);

//   // List state
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [loadingMore, setLoadingMore] = useState(false);
//   const [transactions, setTransactions] = useState([]);
//   const [pagination, setPagination] = useState({
//     page: 1,
//     limit: 20,
//     total: 0,
//     pages: 0,
//   });

//   // Search
//   const [searchTerm, setSearchTerm] = useState("");
//   const [debouncedSearch, setDebouncedSearch] = useState("");

//   // Committed filters
//   const [selectedStatus, setSelectedStatus] = useState(DEFAULT_FILTERS.selectedStatus);
//   const [selectedPaymentMethods, setSelectedPaymentMethods] = useState(
//     DEFAULT_FILTERS.selectedPaymentMethods
//   );
//   const [sortBy, setSortBy] = useState(DEFAULT_FILTERS.sortBy);
//   const [dateRange, setDateRange] = useState(DEFAULT_FILTERS.dateRange);
//   const [minAmount, setMinAmount] = useState(DEFAULT_FILTERS.minAmount);
//   const [maxAmount, setMaxAmount] = useState(DEFAULT_FILTERS.maxAmount);

//   // Draft filters
//   const [showFilterModal, setShowFilterModal] = useState(false);
//   const [showDatePicker, setShowDatePicker] = useState(null);
//   const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);

//   const requestIdRef = useRef(0);

//   const isSuperAdmin = user?.role === "SUPER_ADMIN";

//   const getStoreName = (storeId) => {
//     const store = stores.find(s => s.value === storeId);
//     return store ? store.label : "";
//   };

//   // Load user and stores
//   const loadUserAndStores = async () => {
//     try {
//       const currentUser = await AuthService.getCurrentUser();
//       setUser(currentUser);

//       if (currentUser.role === "SUPER_ADMIN") {
//         const storesData = await StoreService.getStoreOptions();
//         setStores(storesData);
        
//         const currentStoreId = currentUser.currentStoreId?._id || currentUser.currentStoreId;
//         if (currentStoreId) {
//           setSelectedStoreId(currentStoreId);
//         } else if (storesData.length === 1) {
//           setSelectedStoreId(storesData[0].value);
//         }
//       } else {
//         const storeId = currentUser.storeId?._id || currentUser.storeId;
//         setSelectedStoreId(storeId);
//       }
//     } catch (error) {
//       console.error("Failed to load user/stores:", error);
//     }
//   };

//   const hasActiveFilters =
//     selectedStatus.length > 0 ||
//     selectedPaymentMethods.length > 0 ||
//     !!dateRange.startDate ||
//     !!dateRange.endDate ||
//     !!minAmount ||
//     !!maxAmount ||
//     sortBy !== DEFAULT_SORT;

//   const fetchTransactions = useCallback(
//     async (page = 1, append = false) => {
//       const requestId = ++requestIdRef.current;
//       try {
//         if (append) {
//           setLoadingMore(true);
//         } else {
//           setLoading(true);
//         }

//         const params = { page, limit: 20, sort: sortBy };

//         if (debouncedSearch) params.search = debouncedSearch;
//         if (selectedStatus.length > 0) params.status = selectedStatus.join(",");
//         if (selectedPaymentMethods.length > 0) {
//           params.paymentMethods = selectedPaymentMethods.join(",");
//         }
//         if (dateRange.startDate) params.startDate = dateRange.startDate.toISOString();
//         if (dateRange.endDate) params.endDate = dateRange.endDate.toISOString();
//         if (minAmount) params.minAmount = parseFloat(minAmount);
//         if (maxAmount) params.maxAmount = parseFloat(maxAmount);

//         // Add store filter for Super Admin
//         if (isSuperAdmin && selectedStoreId) {
//           params.storeId = selectedStoreId;
//         }

//         const result = await TransactionService.getTransactions(params);

//         if (requestId !== requestIdRef.current) return;

//         setTransactions((prev) =>
//           append ? [...prev, ...(result.transactions || [])] : result.transactions || []
//         );
//         setPagination(result.pagination || { page, limit: 20, total: 0, pages: 0 });
//       } catch (error) {
//         if (requestId !== requestIdRef.current) return;
//         console.error("Error fetching transactions:", error);
//         Alert.alert("Error", "Failed to load transactions");
//       } finally {
//         if (requestId === requestIdRef.current) {
//           setLoading(false);
//           setLoadingMore(false);
//           setRefreshing(false);
//         }
//       }
//     },
//     [
//       debouncedSearch,
//       selectedStatus,
//       selectedPaymentMethods,
//       sortBy,
//       dateRange,
//       minAmount,
//       maxAmount,
//       selectedStoreId,
//       isSuperAdmin,
//     ]
//   );

//   // Initial load
//   useEffect(() => {
//     loadUserAndStores();
//   }, []);

//   // Apply filters when stores are loaded or filters change
//   useEffect(() => {
//     if (user) {
//       fetchTransactions(1);
//     }
//   }, [fetchTransactions]);

//   // Debounce search
//   useEffect(() => {
//     const handle = setTimeout(() => {
//       setDebouncedSearch(searchTerm.trim());
//     }, 500);
//     return () => clearTimeout(handle);
//   }, [searchTerm]);

//   const onRefresh = () => {
//     setRefreshing(true);
//     fetchTransactions(1);
//   };

//   const loadMore = () => {
//     if (!loading && !loadingMore && pagination.page < pagination.pages) {
//       fetchTransactions(pagination.page + 1, true);
//     }
//   };

//   const clearSearch = () => {
//     setSearchTerm("");
//     setDebouncedSearch("");
//   };

//   const submitSearch = () => {
//     setDebouncedSearch(searchTerm.trim());
//   };

//   const clearAllFilters = () => {
//     setSearchTerm("");
//     setDebouncedSearch("");
//     setSelectedStatus(DEFAULT_FILTERS.selectedStatus);
//     setSelectedPaymentMethods(DEFAULT_FILTERS.selectedPaymentMethods);
//     setSortBy(DEFAULT_FILTERS.sortBy);
//     setDateRange(DEFAULT_FILTERS.dateRange);
//     setMinAmount(DEFAULT_FILTERS.minAmount);
//     setMaxAmount(DEFAULT_FILTERS.maxAmount);
//     setShowFilterModal(false);
//   };

//   const openFilterModal = () => {
//     setDraftFilters({
//       selectedStatus,
//       selectedPaymentMethods,
//       sortBy,
//       dateRange,
//       minAmount,
//       maxAmount,
//     });
//     setShowFilterModal(true);
//   };

//   const applyFilterChanges = () => {
//     let { minAmount: min, maxAmount: max } = draftFilters;
//     const minNum = parseFloat(min);
//     const maxNum = parseFloat(max);
//     if (!isNaN(minNum) && !isNaN(maxNum) && minNum > maxNum) {
//       [min, max] = [max, min];
//     }

//     setSelectedStatus(draftFilters.selectedStatus);
//     setSelectedPaymentMethods(draftFilters.selectedPaymentMethods);
//     setSortBy(draftFilters.sortBy);
//     setDateRange(draftFilters.dateRange);
//     setMinAmount(min);
//     setMaxAmount(max);
//     setShowFilterModal(false);
//   };

//   const toggleDraftStatus = (status) => {
//     setDraftFilters((prev) => ({
//       ...prev,
//       selectedStatus: prev.selectedStatus.includes(status)
//         ? prev.selectedStatus.filter((s) => s !== status)
//         : [...prev.selectedStatus, status],
//     }));
//   };

//   const toggleDraftPaymentMethod = (method) => {
//     setDraftFilters((prev) => ({
//       ...prev,
//       selectedPaymentMethods: prev.selectedPaymentMethods.includes(method)
//         ? prev.selectedPaymentMethods.filter((m) => m !== method)
//         : [...prev.selectedPaymentMethods, method],
//     }));
//   };

//   const handleDraftDateChange = (which, selectedDate) => {
//     if (!selectedDate) return;
//     setDraftFilters((prev) => {
//       const next = { ...prev.dateRange, [which]: selectedDate };
//       if (which === "startDate" && next.endDate && selectedDate > next.endDate) {
//         next.endDate = selectedDate;
//       }
//       if (which === "endDate" && next.startDate && selectedDate < next.startDate) {
//         next.startDate = selectedDate;
//       }
//       return { ...prev, dateRange: next };
//     });
//   };

//   const selectStore = (storeId) => {
//     setSelectedStoreId(storeId);
//     setShowStoreModal(false);
//   };

//   const getStatusStyles = (status) => {
//     const colors = STATUS_COLORS[status] || STATUS_COLORS.PENDING;
//     return {
//       container: { backgroundColor: colors.bg },
//       text: { color: colors.text },
//     };
//   };

//   const renderTransaction = ({ item }) => {
//     const statusStyles = getStatusStyles(item.status);

//     return (
//       <TouchableOpacity
//         style={styles.transactionItem}
//         onPress={() => router.push(`/transactions/${item._id}`)}
//         activeOpacity={0.7}
//       >
//         <View style={styles.transactionRow}>
//           <View style={styles.transactionLeft}>
//             <Text style={styles.transactionNumber}>{item.transactionNumber}</Text>
//             <View style={styles.transactionMeta}>
//               <Text style={styles.transactionAttendant}>
//                 {item.salesAttendantId?.firstName} {item.salesAttendantId?.lastName || "N/A"}
//               </Text>
//               <Text style={styles.transactionDot}>•</Text>
//               <Text style={styles.transactionItems}>{item.items?.length || 0} items</Text>
//             </View>
//             <Text style={styles.transactionDate}>{formatDate(item.createdAt)}</Text>
//           </View>
//           <View style={styles.transactionRight}>
//             <Text style={styles.transactionAmount}>{formatCurrency(item.totalAmount)}</Text>
//             <View style={[styles.statusBadge, statusStyles.container]}>
//               <Text style={[styles.statusText, statusStyles.text]}>
//                 {item.status.replace(/_/g, ' ')}
//               </Text>
//             </View>
//             {item.paymentMethod && (
//               <Text style={styles.paymentMethodText}>{item.paymentMethod}</Text>
//             )}
//           </View>
//         </View>
//       </TouchableOpacity>
//     );
//   };

//   const renderStoreModal = () => (
//     <Modal
//       visible={showStoreModal}
//       animationType="slide"
//       transparent={true}
//       onRequestClose={() => setShowStoreModal(false)}
//     >
//       <View style={styles.modalOverlay}>
//         <View style={styles.modalContent}>
//           <View style={styles.modalHeader}>
//             <Text style={styles.modalTitle}>Select Store</Text>
//             <TouchableOpacity onPress={() => setShowStoreModal(false)}>
//               <X size={24} color={Colors.gray500} />
//             </TouchableOpacity>
//           </View>

//           <FlatList
//             data={stores}
//             keyExtractor={(item) => item.value}
//             renderItem={({ item }) => (
//               <TouchableOpacity
//                 style={[
//                   styles.storeItem,
//                   selectedStoreId === item.value && styles.storeItemSelected,
//                 ]}
//                 onPress={() => selectStore(item.value)}
//               >
//                 <View style={styles.storeItemLeft}>
//                   <Store size={20} color={selectedStoreId === item.value ? Colors.white : Colors.gray500} />
//                   <View style={styles.storeItemInfo}>
//                     <Text style={[styles.storeItemName, selectedStoreId === item.value && styles.storeItemTextSelected]}>
//                       {item.label}
//                     </Text>
//                   </View>
//                 </View>
//                 {selectedStoreId === item.value && (
//                   <Check size={20} color={Colors.white} />
//                 )}
//               </TouchableOpacity>
//             )}
//             ListEmptyComponent={() => (
//               <Text style={styles.emptyText}>No stores available</Text>
//             )}
//           />
//         </View>
//       </View>
//     </Modal>
//   );

//   const renderFilterModal = () => (
//     <Modal
//       visible={showFilterModal}
//       animationType="slide"
//       transparent={true}
//       onRequestClose={() => setShowFilterModal(false)}
//     >
//       <View style={styles.modalOverlay}>
//         <View style={styles.modalContent}>
//           <View style={styles.modalHeader}>
//             <Text style={styles.modalTitle}>Filters</Text>
//             <TouchableOpacity
//               onPress={() => setShowFilterModal(false)}
//               style={styles.modalCloseButton}
//             >
//               <X size={24} color={Colors.gray500} />
//             </TouchableOpacity>
//           </View>

//           <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
//             {/* Date Range */}
//             <View style={styles.filterSection}>
//               <Text style={styles.filterSectionTitle}>Date Range</Text>
//               <View style={styles.dateRangeContainer}>
//                 <TouchableOpacity
//                   style={styles.dateButton}
//                   onPress={() => setShowDatePicker("start")}
//                 >
//                   <Calendar size={18} color={Colors.gray500} />
//                   <Text style={styles.dateButtonText}>
//                     {draftFilters.dateRange.startDate
//                       ? formatDateShort(draftFilters.dateRange.startDate)
//                       : "Start Date"}
//                   </Text>
//                 </TouchableOpacity>
//                 <Text style={styles.dateSeparator}>—</Text>
//                 <TouchableOpacity
//                   style={styles.dateButton}
//                   onPress={() => setShowDatePicker("end")}
//                 >
//                   <Calendar size={18} color={Colors.gray500} />
//                   <Text style={styles.dateButtonText}>
//                     {draftFilters.dateRange.endDate
//                       ? formatDateShort(draftFilters.dateRange.endDate)
//                       : "End Date"}
//                   </Text>
//                 </TouchableOpacity>
//                 {(draftFilters.dateRange.startDate || draftFilters.dateRange.endDate) && (
//                   <TouchableOpacity
//                     style={styles.clearDateButton}
//                     onPress={() =>
//                       setDraftFilters((prev) => ({ ...prev, dateRange: DEFAULT_DATE_RANGE }))
//                     }
//                   >
//                     <X size={16} color={Colors.gray400} />
//                   </TouchableOpacity>
//                 )}
//               </View>
//               {showDatePicker && (
//                 <DateTimePicker
//                   value={
//                     showDatePicker === "start"
//                       ? draftFilters.dateRange.startDate || new Date()
//                       : draftFilters.dateRange.endDate || new Date()
//                   }
//                   mode="date"
//                   display="default"
//                   maximumDate={new Date()}
//                   onChange={(event, selectedDate) => {
//                     setShowDatePicker(null);
//                     handleDraftDateChange(
//                       showDatePicker === "start" ? "startDate" : "endDate",
//                       selectedDate
//                     );
//                   }}
//                 />
//               )}
//             </View>

//             {/* Amount Range */}
//             <View style={styles.filterSection}>
//               <Text style={styles.filterSectionTitle}>Amount Range</Text>
//               <View style={styles.amountRangeContainer}>
//                 <View style={styles.amountInputWrapper}>
//                   <Text style={styles.amountPrefix}>Min</Text>
//                   <TextInput
//                     style={styles.amountInput}
//                     placeholder="0"
//                     value={draftFilters.minAmount}
//                     onChangeText={(text) =>
//                       setDraftFilters((prev) => ({
//                         ...prev,
//                         minAmount: sanitizeAmountInput(text),
//                       }))
//                     }
//                     keyboardType="numeric"
//                     placeholderTextColor={Colors.gray400}
//                   />
//                 </View>
//                 <Text style={styles.dateSeparator}>—</Text>
//                 <View style={styles.amountInputWrapper}>
//                   <Text style={styles.amountPrefix}>Max</Text>
//                   <TextInput
//                     style={styles.amountInput}
//                     placeholder="∞"
//                     value={draftFilters.maxAmount}
//                     onChangeText={(text) =>
//                       setDraftFilters((prev) => ({
//                         ...prev,
//                         maxAmount: sanitizeAmountInput(text),
//                       }))
//                     }
//                     keyboardType="numeric"
//                     placeholderTextColor={Colors.gray400}
//                   />
//                 </View>
//               </View>
//             </View>

//             {/* Status Filter */}
//             <View style={styles.filterSection}>
//               <Text style={styles.filterSectionTitle}>Status</Text>
//               <View style={styles.chipContainer}>
//                 {TRANSACTION_STATUSES.map((status) => (
//                   <TouchableOpacity
//                     key={status.value}
//                     style={[
//                       styles.chip,
//                       draftFilters.selectedStatus.includes(status.value) && styles.chipActive,
//                     ]}
//                     onPress={() => toggleDraftStatus(status.value)}
//                   >
//                     <Text
//                       style={[
//                         styles.chipText,
//                         draftFilters.selectedStatus.includes(status.value) &&
//                           styles.chipTextActive,
//                       ]}
//                     >
//                       {status.label}
//                     </Text>
//                   </TouchableOpacity>
//                 ))}
//               </View>
//             </View>

//             {/* Payment Method Filter */}
//             <View style={styles.filterSection}>
//               <Text style={styles.filterSectionTitle}>Payment Method</Text>
//               <View style={styles.chipContainer}>
//                 {PAYMENT_METHODS.map((method) => (
//                   <TouchableOpacity
//                     key={method.value}
//                     style={[
//                       styles.chip,
//                       draftFilters.selectedPaymentMethods.includes(method.value) &&
//                         styles.chipActive,
//                     ]}
//                     onPress={() => toggleDraftPaymentMethod(method.value)}
//                   >
//                     <Text
//                       style={[
//                         styles.chipText,
//                         draftFilters.selectedPaymentMethods.includes(method.value) &&
//                           styles.chipTextActive,
//                       ]}
//                     >
//                       {method.label}
//                     </Text>
//                   </TouchableOpacity>
//                 ))}
//               </View>
//             </View>

//             {/* Sort By */}
//             <View style={styles.filterSection}>
//               <Text style={styles.filterSectionTitle}>Sort By</Text>
//               <View style={styles.sortContainer}>
//                 {SORT_OPTIONS.map((option) => (
//                   <TouchableOpacity
//                     key={option.value}
//                     style={[
//                       styles.sortOption,
//                       draftFilters.sortBy === option.value && styles.sortOptionActive,
//                     ]}
//                     onPress={() =>
//                       setDraftFilters((prev) => ({ ...prev, sortBy: option.value }))
//                     }
//                   >
//                     <Text
//                       style={[
//                         styles.sortOptionText,
//                         draftFilters.sortBy === option.value && styles.sortOptionTextActive,
//                       ]}
//                     >
//                       {option.label}
//                     </Text>
//                   </TouchableOpacity>
//                 ))}
//               </View>
//             </View>
//           </ScrollView>

//           <View style={styles.modalFooter}>
//             <TouchableOpacity style={styles.clearButton} onPress={clearAllFilters}>
//               <RefreshCw size={18} color={Colors.gray500} />
//               <Text style={styles.clearButtonText}>Clear All</Text>
//             </TouchableOpacity>
//             <TouchableOpacity style={styles.applyButton} onPress={applyFilterChanges}>
//               <Text style={styles.applyButtonText}>Apply Filters</Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </View>
//     </Modal>
//   );

//   if (loading && transactions.length === 0) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>
//       <CustomHeader 
//         title="Transactions"
//       />

//       {/* Store Selector Bar - Super Admin Only */}
//       {isSuperAdmin && selectedStoreId && (
//         <View style={styles.storeSelectorBar}>
//           <Store size={16} color={Colors.primary} />
//           <Text style={styles.storeSelectorText}>
//             Store: {getStoreName(selectedStoreId)}
//           </Text>
//           <TouchableOpacity
//             style={styles.storeSelectorChange}
//             onPress={() => setShowStoreModal(true)}
//           >
//             <Text style={styles.storeSelectorChangeText}>Change Store ➔</Text>
//           </TouchableOpacity>
//           {
//           isSuperAdmin && stores.length > 0 && (
//             <TouchableOpacity
//               style={styles.headerButton}
//               onPress={() => setShowStoreModal(true)}
//             >
//               <Store size={20} color={Colors.primary} />
//             </TouchableOpacity>
//           )
//         }
//         </View>
//       )}

//       <View style={styles.header}>
//         <View style={styles.searchContainer}>
//           <Search size={20} color={Colors.gray400} />
//           <TextInput
//             style={styles.searchInput}
//             placeholder="Search by number, customer, item..."
//             value={searchTerm}
//             onChangeText={setSearchTerm}
//             placeholderTextColor={Colors.gray400}
//             returnKeyType="search"
//             onSubmitEditing={submitSearch}
//           />
//           {searchTerm.length > 0 && (
//             <TouchableOpacity onPress={clearSearch}>
//               <X size={18} color={Colors.gray400} />
//             </TouchableOpacity>
//           )}
//         </View>
//         <TouchableOpacity
//           style={[styles.filterButton, hasActiveFilters && styles.filterButtonActive]}
//           onPress={openFilterModal}
//         >
//           <Filter size={20} color={hasActiveFilters ? Colors.white : Colors.gray400} />
//           {hasActiveFilters && <View style={styles.filterBadge} />}
//         </TouchableOpacity>
//       </View>

//       {/* Active Filters Summary */}
//       {hasActiveFilters && (
//         <ScrollView
//           horizontal
//           showsHorizontalScrollIndicator={false}
//           style={styles.filterChipsScroll}
//           contentContainerStyle={styles.filterChipsContent}
//         >
//           {selectedStatus.length > 0 && (
//             <View style={styles.filterChip}>
//               <Text style={styles.filterChipText}>
//                 Status: {selectedStatus
//                   .map((v) => TRANSACTION_STATUSES.find((s) => s.value === v)?.label || v)
//                   .join(", ")}
//               </Text>
//               <TouchableOpacity
//                 onPress={() => setSelectedStatus([])}
//                 style={styles.filterChipRemove}
//               >
//                 <X size={14} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>
//           )}
//           {selectedPaymentMethods.length > 0 && (
//             <View style={styles.filterChip}>
//               <Text style={styles.filterChipText}>
//                 Payment: {selectedPaymentMethods.join(", ")}
//               </Text>
//               <TouchableOpacity
//                 onPress={() => setSelectedPaymentMethods([])}
//                 style={styles.filterChipRemove}
//               >
//                 <X size={14} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>
//           )}
//           {dateRange.startDate && (
//             <View style={styles.filterChip}>
//               <Text style={styles.filterChipText}>
//                 From: {formatDateShort(dateRange.startDate)}
//               </Text>
//               <TouchableOpacity
//                 onPress={() => setDateRange((prev) => ({ ...prev, startDate: null }))}
//                 style={styles.filterChipRemove}
//               >
//                 <X size={14} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>
//           )}
//           {dateRange.endDate && (
//             <View style={styles.filterChip}>
//               <Text style={styles.filterChipText}>
//                 To: {formatDateShort(dateRange.endDate)}
//               </Text>
//               <TouchableOpacity
//                 onPress={() => setDateRange((prev) => ({ ...prev, endDate: null }))}
//                 style={styles.filterChipRemove}
//               >
//                 <X size={14} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>
//           )}
//           {(minAmount || maxAmount) && (
//             <View style={styles.filterChip}>
//               <Text style={styles.filterChipText}>
//                 Amount: {minAmount || "0"} - {maxAmount || "∞"}
//               </Text>
//               <TouchableOpacity
//                 onPress={() => {
//                   setMinAmount("");
//                   setMaxAmount("");
//                 }}
//                 style={styles.filterChipRemove}
//               >
//                 <X size={14} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>
//           )}
//           {sortBy !== DEFAULT_SORT && (
//             <View style={styles.filterChip}>
//               <Text style={styles.filterChipText}>
//                 Sort: {SORT_OPTIONS.find((o) => o.value === sortBy)?.label}
//               </Text>
//               <TouchableOpacity
//                 onPress={() => setSortBy(DEFAULT_SORT)}
//                 style={styles.filterChipRemove}
//               >
//                 <X size={14} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>
//           )}
//           <TouchableOpacity style={styles.clearAllChip} onPress={clearAllFilters}>
//             <Text style={styles.clearAllChipText}>Clear All</Text>
//           </TouchableOpacity>
//         </ScrollView>
//       )}

//       <FlatList
//         style={styles.list}
//         contentContainerStyle={[
//           styles.listContent,
//           transactions.length === 0 && styles.emptyListContent,
//         ]}
//         data={transactions}
//         keyExtractor={(item) => item._id}
//         renderItem={renderTransaction}
//         refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
//         onEndReached={loadMore}
//         onEndReachedThreshold={0.5}
//         ListHeaderComponent={
//           transactions.length > 0 ? (
//             <View style={styles.listHeader}>
//               <Text style={styles.listHeaderText}>
//                 Showing {transactions.length} of {pagination.total} transactions
//                 {isSuperAdmin && selectedStoreId && ` in ${getStoreName(selectedStoreId)}`}
//               </Text>
//             </View>
//           ) : null
//         }
//         ListFooterComponent={
//           loadingMore ? (
//             <ActivityIndicator style={styles.footerLoader} size="small" color={Colors.primary} />
//           ) : null
//         }
//         ListEmptyComponent={() => (
//           <View style={styles.emptyContainer}>
//             <View style={styles.emptyIconContainer}>
//               <Clock size={48} color={Colors.gray300} />
//             </View>
//             <Text style={styles.emptyTitle}>No Transactions Found</Text>
//             <Text style={styles.emptyDescription}>
//               {debouncedSearch || hasActiveFilters
//                 ? "Try adjusting your search or filters"
//                 : isSuperAdmin && !selectedStoreId
//                 ? "Please select a store to view transactions"
//                 : "Start by creating your first transaction"}
//             </Text>
//             {(debouncedSearch || hasActiveFilters) ? (
//               <TouchableOpacity style={styles.clearFiltersButton} onPress={clearAllFilters}>
//                 <Text style={styles.clearFiltersButtonText}>Clear Filters</Text>
//               </TouchableOpacity>
//             ) : isSuperAdmin && !selectedStoreId ? (
//               <TouchableOpacity style={styles.emptyButton} onPress={() => setShowStoreModal(true)}>
//                 <Text style={styles.emptyButtonText}>Select Store</Text>
//               </TouchableOpacity>
//             ) : null}
//           </View>
//         )}
//       />

//       {renderFilterModal()}
//       {renderStoreModal()}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  
//   // Header
//   header: {
//     backgroundColor: Colors.white,
//     padding: Spacing.md,
//     paddingTop: Spacing.lg,
//     flexDirection: "row",
//     alignItems: "center",
//     gap: Spacing.sm,
//     ...Shadows.sm,
//   },
//   headerButton: {
//     padding: Spacing.sm,
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.full,
//   },
  
//   // Store Selector
//   storeSelectorBar: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.primary + "10",
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray200,
//   },
//   storeSelectorText: {
//     flex: 1,
//     fontSize: Typography.sm,
//     color: Colors.primary,
//     marginLeft: Spacing.sm,
//     fontWeight: "500",
//   },
//   storeSelectorChange: {
//     paddingHorizontal: Spacing.sm,
//     paddingVertical: 2,
//   },
//   storeSelectorChangeText: {
//     fontSize: Typography.xs,
//     color: Colors.primary,
//     fontWeight: "600",
//   },

//   searchContainer: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.lg,
//     paddingHorizontal: Spacing.md,
//     gap: Spacing.sm,
//   },
//   searchInput: {
//     flex: 1,
//     paddingVertical: Spacing.md,
//     fontSize: Typography.md,
//     color: Colors.gray900,
//   },
//   filterButton: {
//     padding: Spacing.sm,
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.lg,
//     justifyContent: "center",
//     alignItems: "center",
//     width: 44,
//     height: 44,
//     position: "relative",
//   },
//   filterButtonActive: {
//     backgroundColor: Colors.primary,
//   },
//   filterBadge: {
//     position: "absolute",
//     top: 4,
//     right: 4,
//     width: 10,
//     height: 10,
//     borderRadius: 10,
//     backgroundColor: Colors.error,
//     borderWidth: 2,
//     borderColor: Colors.white,
//   },

//   // Filter Chips
//   filterChipsScroll: {
//     backgroundColor: Colors.white,
//     paddingVertical: Spacing.sm,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray100,
//     maxHeight: 50,
//   },
//   filterChipsContent: {
//     paddingHorizontal: Spacing.md,
//     gap: Spacing.sm,
//   },
//   filterChip: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.primary + "10",
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.xs,
//     borderRadius: BorderRadius.lg,
//     gap: Spacing.xs,
//   },
//   filterChipText: {
//     fontSize: Typography.xs,
//     color: Colors.primary,
//   },
//   filterChipRemove: {
//     padding: 2,
//   },
//   clearAllChip: {
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.xs,
//   },
//   clearAllChipText: {
//     fontSize: Typography.xs,
//     color: Colors.error,
//   },

//   // Transaction Item
//   list: { flex: 1 },
//   listContent: { padding: Spacing.md, gap: Spacing.md },
//   emptyListContent: { flex: 1 },
//   listHeader: {
//     paddingBottom: Spacing.sm,
//   },
//   listHeaderText: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//   },
//   transactionItem: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     ...Shadows.sm,
//   },
//   transactionRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   transactionLeft: { flex: 1, gap: 2 },
//   transactionNumber: {
//     fontSize: Typography.md,
//     fontWeight: "600",
//     color: Colors.gray900,
//   },
//   transactionMeta: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: Spacing.xs,
//   },
//   transactionAttendant: {
//     fontSize: Typography.sm,
//     color: Colors.gray600,
//   },
//   transactionDot: {
//     color: Colors.gray400,
//     fontSize: Typography.xs,
//   },
//   transactionItems: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//   },
//   transactionDate: {
//     fontSize: Typography.xs,
//     color: Colors.gray400,
//   },
//   transactionRight: { alignItems: "flex-end", gap: 2 },
//   transactionAmount: {
//     fontSize: Typography.lg,
//     fontWeight: "bold",
//     color: Colors.primary,
//   },
//   statusBadge: {
//     paddingHorizontal: Spacing.sm,
//     paddingVertical: 2,
//     borderRadius: BorderRadius.sm,
//   },
//   statusText: {
//     fontSize: Typography.xs,
//     fontWeight: "500",
//     textTransform: "capitalize",
//   },
//   paymentMethodText: {
//     fontSize: Typography.xs,
//     color: Colors.gray400,
//     textTransform: "capitalize",
//   },

//   // Empty State
//   emptyContainer: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     paddingVertical: Spacing["4xl"],
//     gap: Spacing.md,
//   },
//   emptyIconContainer: {
//     width: 80,
//     height: 80,
//     borderRadius: 40,
//     backgroundColor: Colors.gray100,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   emptyTitle: {
//     fontSize: Typography.lg,
//     fontWeight: "600",
//     color: Colors.gray700,
//   },
//   emptyDescription: {
//     fontSize: Typography.md,
//     color: Colors.gray500,
//     textAlign: "center",
//     maxWidth: "80%",
//   },
//   clearFiltersButton: {
//     marginTop: Spacing.md,
//     paddingHorizontal: Spacing.lg,
//     paddingVertical: Spacing.sm,
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//   },
//   clearFiltersButtonText: {
//     color: Colors.white,
//     fontWeight: "500",
//   },
//   emptyButton: {
//     marginTop: Spacing.md,
//     backgroundColor: Colors.primary,
//     paddingHorizontal: Spacing["2xl"],
//     paddingVertical: Spacing.md,
//     borderRadius: BorderRadius.lg,
//   },
//   emptyButtonText: { color: Colors.white, fontWeight: "600" },

//   // Modal
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.5)",
//     justifyContent: "flex-end",
//   },
//   modalContent: {
//     backgroundColor: Colors.white,
//     borderTopLeftRadius: BorderRadius.xl,
//     borderTopRightRadius: BorderRadius.xl,
//     maxHeight: "90%",
//     minHeight: "70%",
//   },
//   modalHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     padding: Spacing.lg,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray100,
//   },
//   modalTitle: {
//     fontSize: Typography.lg,
//     fontWeight: "600",
//     color: Colors.gray900,
//   },
//   modalCloseButton: {
//     padding: Spacing.xs,
//   },
//   modalScroll: {
//     paddingHorizontal: Spacing.lg,
//     paddingBottom: Spacing.md,
//   },

//   // Filter Sections
//   filterSection: {
//     marginVertical: Spacing.md,
//   },
//   filterSectionTitle: {
//     fontSize: Typography.md,
//     fontWeight: "600",
//     color: Colors.gray700,
//     marginBottom: Spacing.sm,
//   },

//   // Date Range
//   dateRangeContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: Spacing.sm,
//   },
//   dateButton: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.gray100,
//     padding: Spacing.md,
//     borderRadius: BorderRadius.md,
//     gap: Spacing.sm,
//   },
//   dateButtonText: {
//     fontSize: Typography.sm,
//     color: Colors.gray700,
//   },
//   dateSeparator: {
//     color: Colors.gray400,
//     fontSize: Typography.sm,
//   },
//   clearDateButton: {
//     padding: Spacing.xs,
//   },

//   // Amount Range
//   amountRangeContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: Spacing.sm,
//   },
//   amountInputWrapper: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.md,
//     paddingHorizontal: Spacing.md,
//     gap: Spacing.xs,
//   },
//   amountPrefix: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//     fontWeight: "500",
//   },
//   amountInput: {
//     flex: 1,
//     paddingVertical: Spacing.md,
//     fontSize: Typography.md,
//     color: Colors.gray900,
//   },

//   // Chips
//   chipContainer: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: Spacing.xs,
//   },
//   chip: {
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     borderRadius: BorderRadius.lg,
//     backgroundColor: Colors.gray100,
//     borderWidth: 1,
//     borderColor: "transparent",
//   },
//   chipActive: {
//     backgroundColor: Colors.primary,
//     borderColor: Colors.primary,
//   },
//   chipText: {
//     fontSize: Typography.sm,
//     color: Colors.gray600,
//   },
//   chipTextActive: {
//     color: Colors.white,
//   },

//   // Sort
//   sortContainer: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: Spacing.xs,
//   },
//   sortOption: {
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     borderRadius: BorderRadius.lg,
//     backgroundColor: Colors.gray100,
//     borderWidth: 1,
//     borderColor: "transparent",
//   },
//   sortOptionActive: {
//     backgroundColor: Colors.primary,
//     borderColor: Colors.primary,
//   },
//   sortOptionText: {
//     fontSize: Typography.sm,
//     color: Colors.gray600,
//   },
//   sortOptionTextActive: {
//     color: Colors.white,
//   },

//   // Modal Footer
//   modalFooter: {
//     flexDirection: "row",
//     padding: Spacing.lg,
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray100,
//     gap: Spacing.md,
//   },
//   clearButton: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     paddingVertical: Spacing.md,
//     borderRadius: BorderRadius.lg,
//     backgroundColor: Colors.gray100,
//     gap: Spacing.sm,
//   },
//   clearButtonText: {
//     fontSize: Typography.md,
//     fontWeight: "500",
//     color: Colors.gray600,
//   },
//   applyButton: {
//     flex: 2,
//     paddingVertical: Spacing.md,
//     borderRadius: BorderRadius.lg,
//     backgroundColor: Colors.primary,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   applyButtonText: {
//     fontSize: Typography.md,
//     fontWeight: "600",
//     color: Colors.white,
//   },
//   footerLoader: {
//     paddingVertical: Spacing.lg,
//   },

//   // Store Modal
//   storeItem: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     padding: Spacing.md,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray100,
//   },
//   storeItemSelected: {
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//   },
//   storeItemLeft: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: Spacing.md,
//   },
//   storeItemInfo: {
//     flex: 1,
//   },
//   storeItemName: {
//     fontSize: Typography.md,
//     fontWeight: "500",
//     color: Colors.gray900,
//   },
//   storeItemTextSelected: {
//     color: Colors.white,
//   },
//   emptyText: {
//     textAlign: "center",
//     color: Colors.gray500,
//     padding: Spacing["2xl"],
//   },
// });














// app/(app)/(stacks)/transactions/index.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl,
  Modal, ScrollView, TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Search, Filter, X, Check, ArrowRight, Receipt as ReceiptIcon,
} from 'lucide-react-native';
import { useBusiness } from '../../../../hooks/useBusiness';
import { useCurrency } from '../../../../hooks/useCurrency';
import { formatDate } from '../../../../utils/formatDate';
import api from '../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import EmptyState from '../../../../components/ui/EmptyState';
import SkeletonCard from '../../../../components/ui/Skeleton';
import PaginationBar from '../../../../components/ui/PaginationBar';

const STATUS_LABELS = {
  PENDING: 'Pending', SALES_QR: 'Sales QR', PAID: 'Paid',
  PAYMENT_QR: 'Payment QR', PARTIALLY_RELEASED: 'Partially Released',
  RELEASE_QR: 'Release QR', INVOICE_QR: 'Invoice QR', COMPLETED: 'Completed',
  CANCELLED: 'Cancelled', REFUNDED: 'Refunded',
};

const STATUS_COLORS = {
  PENDING: { bg: '#FEF3C7', text: '#92400E' },
  SALES_QR: { bg: '#DBEAFE', text: '#1E40AF' },
  PAID: { bg: '#EDE9FE', text: '#5B21B6' },
  PAYMENT_QR: { bg: '#EDE9FE', text: '#5B21B6' },
  PARTIALLY_RELEASED: { bg: '#FEF3C7', text: '#92400E' },
  RELEASE_QR: { bg: '#FCE4EC', text: '#831843' },
  INVOICE_QR: { bg: '#F0FDF4', text: '#166534' },
  COMPLETED: { bg: '#D1FAE5', text: '#065F46' },
  CANCELLED: { bg: '#FEE2E2', text: '#991B1B' },
  REFUNDED: { bg: '#FEE2E2', text: '#991B1B' },
};

export default function TransactionsScreen() {
  const router = useRouter();
  const { activeBusiness } = useBusiness();
  const useAuthStore = require('../../../../stores/authStore').default;
  const currentStore = useAuthStore((s) => s.currentStore);
  const storeVersion = useAuthStore((s) => s.storeVersion);
  const activeStoreId = currentStore?._id || (typeof currentStore === 'string' ? currentStore : null);
  const { format } = useCurrency();

  const [txns, setTxns] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState([]);
  const [sortBy, setSortBy] = useState('createdAt_desc');
  const [showFilters, setShowFilters] = useState(false);
  const [draftStatuses, setDraftStatuses] = useState([]);
  const [draftSort, setDraftSort] = useState('createdAt_desc');
  const requestIdRef = useRef(0);

  const activeFiltersCount =
    (statusFilter.length > 0 ? 1 : 0) + (sortBy !== 'createdAt_desc' ? 1 : 0);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    const rid = ++requestIdRef.current;
    try {
      setError(null);
      const params = { page, limit: 20 };
      if (activeStoreId) params.storeId = String(activeStoreId);
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter.length > 0) params.status = statusFilter.join(',');
      params.sort = sortBy;

      const res = await api.get('/transactions', { params });
      if (rid === requestIdRef.current) {
        setTxns(res.data.data.transactions || []);
        const pg = res.data.data?.pagination;
        if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
      }
    } catch (err) {
      if (rid === requestIdRef.current) {
        setError(err?.response?.data?.message || 'Failed to load transactions');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, debouncedSearch, statusFilter, sortBy, activeStoreId]);

  useEffect(() => {
    setPage(1);
    setTxns([]);
    setLoading(true);
  }, [activeStoreId, storeVersion]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, sortBy]);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, activeStoreId, storeVersion, load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const openFilters = () => {
    setDraftStatuses(statusFilter);
    setDraftSort(sortBy);
    setShowFilters(true);
  };

  const applyFilters = () => {
    setStatusFilter(draftStatuses);
    setSortBy(draftSort);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setDraftStatuses([]);
    setDraftSort('createdAt_desc');
  };

  const toggleStatus = (s) => {
    setDraftStatuses((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
  };

  const renderTxn = ({ item }) => {
    const sc = STATUS_COLORS[item.status] || STATUS_COLORS.PENDING;
    return (
      <Card
        onPress={() => router.push(`/transactions/${item._id}`)}
        style={styles.txnCard}
      >
        <View style={styles.rowBetween}>
          <Text style={styles.txnNumber}>{item.transactionNumber}</Text>
          <View style={[styles.badge, { backgroundColor: sc.bg }]}>
            <Text style={[styles.badgeText, { color: sc.text }]}>
              {STATUS_LABELS[item.status] || item.status}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>
            {item.salesAttendantId?.firstName} {item.salesAttendantId?.lastName || 'N/A'}
          </Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.metaText}>
            {item.items?.length || 0} items
          </Text>
        </View>

        <View style={styles.rowBetween}>
          <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
          <Text style={styles.amount}>{format(item.totalAmount)}</Text>
        </View>
      </Card>
    );
  };

  const clearSearch = () => setSearch('');

  return (
    <Screen
      scroll={false}
      header={
        <ScreenHeader
          title="Transactions"
          showBack
          rightAction={
            <TouchableOpacity
              onPress={openFilters}
              style={styles.filterBtn}
            >
              <Filter
                size={20}
                color={activeFiltersCount > 0 ? colors.primary : colors.gray[600]}
              />
              {activeFiltersCount > 0 && <View style={styles.filterDot} />}
            </TouchableOpacity>
          }
        />
      }
    >
      {/* Search bar */}
      <View style={styles.searchBar}>
        <Search size={18} color={colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search transactions…"
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={colors.gray[400]}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={clearSearch}>
            <X size={18} color={colors.gray[400]} />
          </TouchableOpacity>
        )}
      </View>

      {/* Active filters chips */}
      {activeFiltersCount > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.chips, { flexGrow: 0, flexShrink: 0 }]}>
          {statusFilter.length > 0 && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>
                {statusFilter.map((s) => STATUS_LABELS[s]).join(', ')}
              </Text>
              <TouchableOpacity onPress={() => setStatusFilter([])}>
                <X size={12} color={colors.primary} />
              </TouchableOpacity>
            </View>
          )}
          {sortBy !== 'createdAt_desc' && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>
                {sortBy === 'totalAmount_desc' ? 'Highest first' : 'Lowest first'}
              </Text>
              <TouchableOpacity onPress={() => setSortBy('createdAt_desc')}>
                <X size={12} color={colors.primary} />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}

      {loading ? (
        <View style={{ padding: spacing[4], gap: spacing[3] }}>
          {[1, 2, 3, 4].map((k) => (
            <SkeletonCard key={k} />
          ))}
        </View>
      ) : error ? (
        <EmptyState
          icon={<ReceiptIcon size={40} color={colors.error} />}
          title="Couldn't load transactions"
          description={error}
          action={<Button variant="primary" title="Retry" onPress={load} />}
        />
      ) : txns.length === 0 ? (
        <EmptyState
          icon={<ReceiptIcon size={40} color={colors.gray[400]} />}
          title="No transactions yet"
          description={
            debouncedSearch || activeFiltersCount > 0
              ? 'Try adjusting your search or filters'
              : 'Sales will appear here once you start selling'
          }
        />
      ) : (
        <FlatList
          data={txns}
          keyExtractor={(t) => t._id}
          renderItem={renderTxn}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListFooterComponent={
            <PaginationBar
              page={page}
              totalPages={pagination.pages}
              total={pagination.total}
              loading={loading}
              onPageChange={setPage}
            />
          }
        />
      )}

      {/* Filter bottom sheet */}
      <Modal visible={showFilters} transparent animationType="slide" onRequestClose={() => setShowFilters(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filter & Sort</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <X size={22} color={colors.gray[500]} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody}>
              <Text style={styles.filterLabel}>Status</Text>
              <View style={styles.statusGrid}>
                {Object.keys(STATUS_LABELS).map((s) => (
                  <TouchableOpacity
                    key={s}
                    onPress={() => toggleStatus(s)}
                    style={[
                      styles.statusChip,
                      draftStatuses.includes(s) && styles.statusChipActive,
                    ]}
                  >
                    {draftStatuses.includes(s) && <Check size={14} color={colors.white} />}
                    <Text
                      style={[
                        styles.statusChipText,
                        draftStatuses.includes(s) && styles.statusChipTextActive,
                      ]}
                    >
                      {STATUS_LABELS[s]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.filterLabel, { marginTop: spacing[5] }]}>Sort by</Text>
              <View>
                {[
                  { value: 'createdAt_desc', label: 'Newest first' },
                  { value: 'createdAt_asc', label: 'Oldest first' },
                  { value: 'totalAmount_desc', label: 'Highest amount' },
                  { value: 'totalAmount_asc', label: 'Lowest amount' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setDraftSort(opt.value)}
                    style={styles.sortOption}
                  >
                    <Text style={styles.sortOptionText}>{opt.label}</Text>
                    {draftSort === opt.value && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={styles.sheetFooter}>
              <Button variant="secondary" onPress={clearFilters} style={{ flex: 1 }}>
                Clear
              </Button>
              <Button variant="primary" onPress={applyFilters} style={{ flex: 1 }}>
                Apply
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    fontSize: typography.size.md,
    color: colors.gray[900],
  },
  filterBtn: { padding: 8, position: 'relative' },
  filterDot: {
    position: 'absolute', top: 4, right: 4,
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: colors.primary,
  },
  chips: {
    paddingHorizontal: spacing[4],
    marginBottom: spacing[2],
    maxHeight: 40,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    marginRight: spacing[2],
  },
  chipText: {
    fontSize: typography.size.xs,
    color: colors.primary,
    fontWeight: typography.weight.medium,
  },
  listContent: { padding: spacing[4], paddingTop: 0 },
  txnCard: { marginBottom: spacing[3] },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  txnNumber: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  badge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  badgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[2],
    gap: spacing[1],
  },
  metaText: { fontSize: typography.size.sm, color: colors.gray[500] },
  dot: { color: colors.gray[400] },
  date: {
    fontSize: typography.size.xs,
    color: colors.gray[400],
    marginTop: spacing[2],
  },
  amount: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.primary,
    marginTop: spacing[2],
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: typography.size.md, color: colors.gray[500] },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  sheetBody: { padding: spacing[4] },
  filterLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing[3],
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
  },
  statusChipActive: { backgroundColor: colors.primary },
  statusChipText: {
    fontSize: typography.size.sm,
    color: colors.gray[700],
  },
  statusChipTextActive: {
    color: colors.white,
    fontWeight: typography.weight.medium,
  },
  sortOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sortOptionText: {
    fontSize: typography.size.md,
    color: colors.gray[700],
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: spacing[3],
    padding: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});