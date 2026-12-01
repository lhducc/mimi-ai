package com.mimi.bamboobean.order;

public enum OrderStatus {
    PENDING_PAYMENT("Chờ thanh toán"),
    CONFIRMED("Đã xác nhận"),
    PREPARING("Đang pha chế"),
    READY_FOR_PICKUP("Sẵn sàng để lấy"),
    DELIVERING("Đang giao hàng"),
    COMPLETED("Hoàn tất"),
    CANCELLED("Đã hủy");

    private final String label;

    OrderStatus(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
