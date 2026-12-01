package com.mimi.bamboobean.order;

/** Trạng thái thanh toán của đơn, tách biệt với trạng thái xử lý đơn (OrderStatus). */
public enum OrderPaymentStatus {
    UNPAID,
    PENDING,
    PAID,
    FAILED,
    EXPIRED,
    /** Đơn đã thanh toán nhưng bị hủy. Sandbox không giả lập hoàn tiền; chỉ đánh dấu cần hoàn. */
    REFUND_PENDING
}
