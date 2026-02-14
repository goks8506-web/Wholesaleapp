// components/DeliveryChallanPDF.jsx
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11 },
  title: { fontSize: 24, textAlign: "center", marginBottom: 5, color: "#b91c1c" },
  subtitle: { fontSize: 10, textAlign: "center", marginBottom: 20, color: "#666" },
  section: { marginBottom: 15 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  label: { fontWeight: "bold" },
  tableHeader: { flexDirection: "row", backgroundColor: "#1e40af", color: "white", padding: 6 },
  tableRow: { flexDirection: "row", padding: 6, borderBottom: "1px solid #ddd" },
  colSno: { width: "6%" },
  colBrand: { width: "18%" },
  colDesc: { width: "40%" },
  colCases: { width: "10%", textAlign: "center" },
  colQty: { width: "10%", textAlign: "center" },
  colGodown: { width: "16%", textAlign: "center", color: "#dc2626", fontWeight: "bold" },
  total: { marginTop: 20, padding: 12, backgroundColor: "#fef3c7", textAlign: "center", fontSize: 14, fontWeight: "bold" },
});

export default function DeliveryChallanPDF({ booking, dispatches }) {
  const totalCases = dispatches.reduce((sum, d) => sum + d.dispatched_cases, 0);
  const totalQty = dispatches.reduce((sum, d) => sum + d.dispatched_qty, 0);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>DELIVERY CHALLAN</Text>
        <Text style={styles.subtitle}>Goods once sold will not be taken back or exchanged</Text>

        <View style={styles.section}>
          <View style={styles.row}>
            <View>
              <Text style={styles.label}>To:</Text>
              <Text>{booking.customer_name}</Text>
              {booking.customer_address && <Text>{booking.customer_address}</Text>}
              {booking.customer_gstin && <Text>GSTIN: {booking.customer_gstin}</Text>}
            </View>
            <View style={{ textAlign: "right" }}>
              <Text>Date: {new Date().toLocaleDateString("en-IN")}</Text>
              <Text>Challan No: DC-{booking.bill_no}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.tableHeader}>
            <Text style={styles.colSno}>S.No</Text>
            <Text style={styles.colBrand}>Brand</Text>
            <Text style={styles.colDesc}>Product</Text>
            <Text style={styles.colCases}>Cases</Text>
            <Text style={styles.colQty}>Qty</Text>
            <Text style={styles.colGodown}>Godown</Text>
          </View>

          {dispatches.map((item, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.colSno}>{i + 1}</Text>
              <Text style={styles.colBrand}>{item.brand || "—"}</Text>
              <Text style={styles.colDesc}>{item.product_name}</Text>
              <Text style={styles.colCases}>{item.dispatched_cases}</Text>
              <Text style={styles.colQty}>{item.dispatched_qty}</Text>
              <Text style={styles.colGodown}>{item.godown || "Main Godown"}</Text>
            </View>
          ))}
        </View>

        <View style={styles.total}>
          <Text>Total Cases: {totalCases}   |   Total Quantity: {totalQty}</Text>
        </View>

        <View style={{ marginTop: 30, padding: 12, backgroundColor: "#f0f9ff", border: "1px dashed #3b82f6" }}>
          <Text style={{ fontSize: 13, fontWeight: "bold", marginBottom: 6 }}>Transport Details</Text>
          <Text>Through: {booking.through || "Own Transport"}</Text>
          {booking.lr_number && <Text>LR No: {booking.lr_number}</Text>}
        </View>
      </Page>
    </Document>
  );
}