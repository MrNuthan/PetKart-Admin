import { adminService } from "./adminService";

export interface SystemNotification {
  id: string; // generated client-side: type-dbId (e.g. order-1025)
  type: "new_order" | "order_delivered" | "payment_received" | "low_stock" | "new_review" | "new_user";
  title: string;
  description: string;
  time: string; // ISO String
  read: boolean;
  dismissed: boolean;
}

export const notificationService = {
  fetchNotifications: async (): Promise<SystemNotification[]> => {
    try {
      // Fetch datasets in parallel from adminService
      const [orders, products, reviews, users] = await Promise.all([
        adminService.fetchOrders().catch(() => []),
        adminService.fetchProducts().catch(() => []),
        adminService.fetchReviews().catch(() => []),
        adminService.fetchUsers().catch(() => []),
      ]);

      const notifications: SystemNotification[] = [];

      // Read status maps from localStorage
      const readMapStr = localStorage.getItem("petkart_notifications_read") || "{}";
      const dismissedMapStr = localStorage.getItem("petkart_notifications_dismissed") || "{}";
      const readMap = JSON.parse(readMapStr);
      const dismissedMap = JSON.parse(dismissedMapStr);

      const markState = (notifId: string, timestamp: string) => {
        return {
          id: notifId,
          read: !!readMap[notifId],
          dismissed: !!dismissedMap[notifId],
          time: timestamp,
        };
      };

      // 1. Orders notifications (placed within last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      orders.forEach((order) => {
        const orderDate = new Date(order.created_at);
        if (orderDate >= sevenDaysAgo) {
          // New Order Notification
          const newOrderKey = `new_order-${order.id}`;
          notifications.push({
            ...markState(newOrderKey, order.created_at),
            type: "new_order",
            title: "New Order Placed",
            description: `${order.customer_name || "A customer"} placed order #ORD-${order.id} for ₹${Number(order.total_amount).toLocaleString("en-IN")}.`,
          });

          // Delivered Notification
          if (order.status === "Delivered") {
            const deliveredKey = `order_delivered-${order.id}`;
            notifications.push({
              ...markState(deliveredKey, order.created_at), // Using order.created_at or a slightly modified time as order status update date is not directly available, or just order's timestamp
              type: "order_delivered",
              title: "Order Delivered",
              description: `Order #ORD-${order.id} has been successfully delivered.`,
            });
          }

          // Payment Received Notification
          if (order.status !== "Cancelled") {
            const paymentKey = `payment_received-${order.id}`;
            notifications.push({
              ...markState(paymentKey, order.created_at),
              type: "payment_received",
              title: "Payment Received",
              description: `Payment of ₹${Number(order.total_amount).toLocaleString("en-IN")} received for Order #ORD-${order.id} via ${order.payment_method || "Online Payment"}.`,
            });
          }
        }
      });

      // 2. Low Stock Notification
      products.forEach((product) => {
        if (product.stock <= 5) {
          const lowStockKey = `low_stock-${product.id}`;
          // Generate a deterministic timestamp or daily alert
          const timestamp = product.updated_at || product.created_at || new Date().toISOString();
          notifications.push({
            ...markState(lowStockKey, timestamp),
            type: "low_stock",
            title: "Low Stock Alert",
            description: `Product "${product.name}" is running low on stock. Only ${product.stock} left in inventory.`,
          });
        }
      });

      // 3. New Review Notification (last 7 days)
      reviews.forEach((review) => {
        const reviewDate = new Date(review.created_at);
        if (reviewDate >= sevenDaysAgo) {
          const reviewKey = `new_review-${review.id}`;
          notifications.push({
            ...markState(reviewKey, review.created_at),
            type: "new_review",
            title: "New Product Review",
            description: `${review.user_name || "A user"} rated "${review.product_name}" with ${review.rating} stars.`,
          });
        }
      });

      // 4. New User Registration (last 7 days)
      users.forEach((u) => {
        const joinDate = new Date(u.date_joined);
        if (joinDate >= sevenDaysAgo) {
          const userKey = `new_user-${u.id}`;
          notifications.push({
            ...markState(userKey, u.date_joined),
            type: "new_user",
            title: "New User Registered",
            description: `${u.first_name && u.last_name ? `${u.first_name} ${u.last_name}` : u.username} created an account (${u.email}).`,
          });
        }
      });

      // Filter out dismissed, sort by latest timestamp first
      return notifications
        .filter((n) => !n.dismissed)
        .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
    } catch (error) {
      console.error("Failed to build notifications", error);
      return [];
    }
  },

  markAsRead: (id: string) => {
    const readMapStr = localStorage.getItem("petkart_notifications_read") || "{}";
    const readMap = JSON.parse(readMapStr);
    readMap[id] = true;
    localStorage.setItem("petkart_notifications_read", JSON.stringify(readMap));
  },

  markAllAsRead: (ids: string[]) => {
    const readMapStr = localStorage.getItem("petkart_notifications_read") || "{}";
    const readMap = JSON.parse(readMapStr);
    ids.forEach((id) => {
      readMap[id] = true;
    });
    localStorage.setItem("petkart_notifications_read", JSON.stringify(readMap));
  },

  dismissNotification: (id: string) => {
    const dismissedMapStr = localStorage.getItem("petkart_notifications_dismissed") || "{}";
    const dismissedMap = JSON.parse(dismissedMapStr);
    dismissedMap[id] = true;
    localStorage.setItem("petkart_notifications_dismissed", JSON.stringify(dismissedMap));
  },
};
