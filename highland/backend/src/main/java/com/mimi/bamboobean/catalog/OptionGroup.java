package com.mimi.bamboobean.catalog;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

/** Nhóm tùy chọn: lượng đá, lượng đường, topping... */
@Entity
@Table(name = "option_group")
@Getter
@Setter
public class OptionGroup {

    public enum SelectionType { SINGLE, MULTI }

    @Id
    private String id;
    private String name;
    @Enumerated(EnumType.STRING)
    private SelectionType selectionType;
    /** Nhóm bắt buộc: nếu client không chọn, hệ thống tự áp dụng lựa chọn mặc định. */
    private boolean required;
    private int minSelect;
    private int maxSelect;
    private int sortOrder;

    @OneToMany(mappedBy = "group", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<OptionItem> options = new ArrayList<>();

    public int effectiveMaxSelect() {
        return selectionType == SelectionType.SINGLE ? 1 : maxSelect;
    }
}
