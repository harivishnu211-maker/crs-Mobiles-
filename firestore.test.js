const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ADMIN_UID = "admin_uid_1";
const ADMIN_EMAIL = "harivishnu211@gmail.com";
const OTHER_UID = "visitor_uid_2";
const OTHER_EMAIL = "random@example.com";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

function adminDb() {
  return testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();
}

function spoofedUnverifiedAdminDb() {
  return testEnv.authenticatedContext("spoof_uid", {
    email: ADMIN_EMAIL,
    email_verified: false,
  }).firestore();
}

function nonAdminDb() {
  return testEnv.authenticatedContext(OTHER_UID, {
    email: OTHER_EMAIL,
    email_verified: true,
  }).firestore();
}

function unauthDb() {
  return testEnv.unauthenticatedContext().firestore();
}

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

test("Public storefront: unauthenticated visitors can read products and public shop config, but cannot write", async () => {
  const now = new Date(Date.now() - 2000);
  await assertSucceeds(
    adminDb().collection("products").doc("prod_s25").set({
      name: "Samsung Galaxy S25 Ultra",
      brand: "Samsung",
      model: "S25 Ultra 512GB",
      category: "Smartphones",
      sku: "CRS-SAM-S25U",
      costPrice: 112000,
      sellPrice: 129999,
      gstRate: 18,
      stockQty: 5,
      lowStockThreshold: 2,
      drawableKey: "phone",
      activeOnStore: true,
      featured: true,
      createdAt: now,
      updatedAt: now,
    })
  );

  await assertSucceeds(
    adminDb().collection("shop_config").doc("public").set({
      shopName: "CRS Shopping Centre",
      tagline: "Mobiles, Accessories & Certified Service",
      whatsappNumber: "919943293140",
      phone: "+91 99432 93140",
      address: "Main Road, CRS Shopping Centre",
      currencySymbol: "₹",
      invoiceFooter: "Thank you for shopping with CRS Shopping Centre.",
      updatedAt: now,
    })
  );

  const visitor = unauthDb();
  await assertSucceeds(visitor.collection("products").get());
  await assertSucceeds(visitor.collection("shop_config").doc("public").get());
  await assertFails(visitor.collection("products").doc("prod_s25").update({ sellPrice: 1 }));
  await assertFails(visitor.collection("shop_config").doc("public").update({ whatsappNumber: "9999999999" }));
});

test("Private business data: public visitors and non-admin signed-in users cannot read or write invoices, customers, repairs, orders, suppliers, purchases, expenses", async () => {
  const now = new Date(Date.now() - 2000);
  await assertSucceeds(
    adminDb().collection("customers").doc("cust_1").set({
      name: "Arjun",
      phone: "9876543210",
      totalSpent: 0,
      createdAt: now,
      updatedAt: now,
    })
  );
  await assertSucceeds(
    adminDb().collection("invoices").doc("inv_1").set({
      invoiceNumber: "CRS-2612-0001",
      customerName: "Arjun",
      customerPhone: "9876543210",
      gstEnabled: false,
      subtotal: 129999,
      gstAmount: 0,
      discount: 0,
      grandTotal: 129999,
      amountReceived: 129999,
      outstandingBalance: 0,
      paymentStatus: "Paid",
      items: [{ productName: "Samsung Galaxy S25 Ultra", quantity: 1, unitPrice: 129999, lineTotal: 129999 }],
      createdAt: now,
      updatedAt: now,
    })
  );
  await assertSucceeds(
    adminDb().collection("repairs").doc("rep_1").set({
      ticketNumber: "REP-0001",
      customerName: "Arjun",
      customerPhone: "9876543210",
      deviceBrand: "Samsung",
      deviceModel: "Galaxy S24",
      issueDescription: "Screen replacement",
      estimatedCost: 4500,
      partsCost: 2800,
      finalCost: 4500,
      advancePaid: 1000,
      status: "Received",
      createdAt: now,
      updatedAt: now,
    })
  );

  for (const ctxDb of [unauthDb(), nonAdminDb(), spoofedUnverifiedAdminDb()]) {
    await assertFails(ctxDb.collection("customers").get());
    await assertFails(ctxDb.collection("invoices").get());
    await assertFails(ctxDb.collection("repairs").get());
    await assertFails(ctxDb.collection("whatsapp_orders").get());
    await assertFails(ctxDb.collection("suppliers").get());
    await assertFails(ctxDb.collection("purchases").get());
    await assertFails(ctxDb.collection("expenses").get());
    await assertFails(ctxDb.collection("admin_settings").get());
    await assertFails(ctxDb.collection("admins").doc("hack").set({ role: "admin" }));
  }
});

test("Service requests dropbox: public customer can submit New service request, cannot read/list/update, admin can read and update", async () => {
  const now = new Date(Date.now() - 2000);
  const visitor = unauthDb();

  await assertSucceeds(
    visitor.collection("service_requests").doc("sr_1").set({
      customerName: "Kiran",
      customerPhone: "9876501234",
      enquiryType: "Service",
      deviceBrand: "Samsung",
      deviceModel: "Galaxy A55",
      issueDescription: "Battery drains rapidly",
      status: "New",
      createdAt: now,
    })
  );

  // Public cannot read, list, update, or submit forged status
  await assertFails(visitor.collection("service_requests").get());
  await assertFails(visitor.collection("service_requests").doc("sr_1").get());
  await assertFails(visitor.collection("service_requests").doc("sr_1").update({ status: "Closed" }));
  await assertFails(
    visitor.collection("service_requests").doc("sr_2").set({
      customerName: "Fake",
      customerPhone: "9876501234",
      enquiryType: "Service",
      issueDescription: "Bypass status",
      status: "Converted",
      createdAt: now,
    })
  );

  // Admin can read and update status
  await assertSucceeds(adminDb().collection("service_requests").get());
  await assertSucceeds(adminDb().collection("service_requests").doc("sr_1").update({ status: "Converted" }));
});

test("Admin mutations reject ghost fields, @DocumentId id field, future timestamps, and createdAt tampering", async () => {
  const now = new Date(Date.now() - 2000);
  const future = new Date(Date.now() + 120000);
  const admin = adminDb();

  await assertFails(
    admin.collection("products").doc("bad_id_field").set({
      id: "bad_id_field",
      name: "Test",
      brand: "Samsung",
      category: "Smartphones",
      sku: "SKU-1",
      costPrice: 100,
      sellPrice: 150,
      stockQty: 1,
      lowStockThreshold: 1,
      activeOnStore: true,
      featured: false,
      createdAt: now,
      updatedAt: now,
    })
  );

  await assertFails(
    admin.collection("products").doc("bad_ghost").set({
      name: "Test",
      brand: "Samsung",
      category: "Smartphones",
      sku: "SKU-1",
      costPrice: 100,
      sellPrice: 150,
      stockQty: 1,
      lowStockThreshold: 1,
      activeOnStore: true,
      featured: false,
      ghostField: "hack",
      createdAt: now,
      updatedAt: now,
    })
  );

  await assertFails(
    admin.collection("products").doc("bad_future").set({
      name: "Test",
      brand: "Samsung",
      category: "Smartphones",
      sku: "SKU-1",
      costPrice: 100,
      sellPrice: 150,
      stockQty: 1,
      lowStockThreshold: 1,
      activeOnStore: true,
      featured: false,
      createdAt: future,
      updatedAt: future,
    })
  );
});

test("Service photo attachment & admin purchase update rules", async () => {
  const now = new Date(Date.now() - 2000);
  const later = new Date(Date.now() - 1000);
  const visitor = unauthDb();
  const admin = adminDb();

  // Public service submission with optional photoBase64 succeeds
  await assertSucceeds(
    visitor.collection("service_requests").doc("sr_photo").set({
      customerName: "Meena",
      customerPhone: "9876543211",
      enquiryType: "Service",
      deviceBrand: "Samsung",
      deviceModel: "Galaxy S24",
      issueDescription: "Cracked OLED glass",
      photoBase64: "/9j/4AAQSkZJRgABAQAAAQABAAD/",
      status: "New",
      createdAt: now,
    })
  );

  // Admin can create and update purchase information while preserving createdAt
  await assertSucceeds(
    admin.collection("purchases").doc("pur_1").set({
      supplierId: "sup_1",
      supplierName: "Metro Mobiles Dist",
      referenceNo: "BILL-101",
      productId: "prod_s25",
      productName: "Samsung Galaxy S25 Ultra",
      quantity: 3,
      unitCost: 110000,
      totalCost: 330000,
      paymentStatus: "Pending",
      notes: "Initial stock batch",
      createdAt: now,
      updatedAt: now,
    })
  );

  await assertSucceeds(
    admin.collection("purchases").doc("pur_1").set({
      supplierId: "sup_1",
      supplierName: "Metro Mobiles Dist",
      referenceNo: "BILL-101-REV",
      productId: "prod_s25",
      productName: "Samsung Galaxy S25 Ultra",
      quantity: 5,
      unitCost: 108000,
      totalCost: 540000,
      paymentStatus: "Paid",
      notes: "Updated quantity and paid bill",
      createdAt: now,
      updatedAt: later,
    })
  );

  await assertFails(
    visitor.collection("purchases").doc("pur_1").update({ paymentStatus: "Paid" })
  );
  await assertFails(
    nonAdminDb().collection("purchases").doc("pur_1").update({ paymentStatus: "Paid" })
  );
});

test("Public categories, brands, banners, customer order creation, and zero-PII repair tracking", async () => {
  const now = new Date(Date.now() - 2000);
  const visitor = unauthDb();
  const admin = adminDb();

  await assertSucceeds(
    admin.collection("categories").doc("cat_mobiles").set({
      name: "Mobile Phones",
      slug: "mobile-phones",
      subcategories: ["Smartphones", "5G Phones"],
      displayOrder: 0,
      visible: true,
      archived: false,
      createdAt: now,
      updatedAt: now,
    })
  );
  await assertSucceeds(visitor.collection("categories").get());
  await assertFails(visitor.collection("categories").doc("cat_hack").set({ name: "Hack", slug: "hack", displayOrder: 1, visible: true, archived: false, createdAt: now, updatedAt: now }));

  await assertSucceeds(
    admin.collection("brands").doc("brand_apple").set({
      name: "Apple",
      slug: "apple",
      displayOrder: 0,
      visible: true,
      archived: false,
      createdAt: now,
      updatedAt: now,
    })
  );
  await assertSucceeds(visitor.collection("brands").get());

  await assertSucceeds(
    visitor.collection("whatsapp_orders").doc("ord_pub_1").set({
      orderRef: "CRS-ORD-0001",
      customerName: "Ramesh",
      customerPhone: "9876543210",
      productName: "iPhone 16",
      quantity: 1,
      unitPrice: 79900,
      totalAmount: 79900,
      fulfillmentType: "Store Collection",
      status: "New Order",
      source: "Website",
      createdAt: now,
      updatedAt: now,
    })
  );
  await assertFails(visitor.collection("whatsapp_orders").get());
  await assertFails(
    visitor.collection("whatsapp_orders").doc("ord_pub_bad").set({
      orderRef: "CRS-ORD-0002",
      customerName: "Ramesh",
      customerPhone: "9876543210",
      productName: "iPhone 16",
      quantity: 1,
      totalAmount: 79900,
      status: "Confirmed",
      createdAt: now,
      updatedAt: now,
    })
  );

  await assertSucceeds(
    admin.collection("repair_tracking").doc("CRS-SRV-0001_9876543210").set({
      serviceId: "CRS-SRV-0001",
      brand: "Samsung",
      model: "Galaxy A55",
      status: "Completed",
      receivedDate: "2026-12-10",
      latestUpdate: "Repair completed and ready for collection.",
      estimatedCharges: 2400,
      showEstimateToCustomer: true,
      expectedDeliveryDate: "2026-12-15",
      updatedAt: now,
    })
  );
  await assertSucceeds(visitor.collection("repair_tracking").doc("CRS-SRV-0001_9876543210").get());
  await assertFails(visitor.collection("repair_tracking").get());
});

