package com.mimi.bamboobean.routing;

import java.util.ArrayList;
import java.util.List;

import com.mimi.bamboobean.common.Support;

/** Hinh hoc tren polyline [[lat,lng],...]: noi suy theo chieu dai, diem gan nhat, rut gon. */
public final class RouteGeometry {

    private RouteGeometry() {
    }

    /** Tong chieu dai (km) cua polyline. */
    public static double length(List<double[]> pts) {
        double sum = 0;
        for (int i = 1; i < pts.size(); i++) {
            sum += seg(pts, i);
        }
        return sum;
    }

    private static double seg(List<double[]> pts, int i) {
        return Support.distanceKm(pts.get(i - 1)[0], pts.get(i - 1)[1], pts.get(i)[0], pts.get(i)[1]);
    }

    /** Diem tai ti le f (0..1) chieu dai doc theo polyline. */
    public static double[] pointAt(List<double[]> pts, double f) {
        List<double[]> p = prefix(pts, f);
        double[] last = p.get(p.size() - 1);
        return new double[] { last[0], last[1] };
    }

    /**
     * Phan polyline tu dau den ti le f, moi phan tu la {lat, lng, fraction}; phan tu cuoi la diem noi suy tai f.
     * Polyline rong thi tra danh sach rong.
     */
    public static List<double[]> prefix(List<double[]> pts, double f) {
        List<double[]> out = new ArrayList<>();
        if (pts.isEmpty()) {
            return out;
        }
        f = Math.max(0, Math.min(1, f));
        double total = length(pts);
        out.add(new double[] { pts.get(0)[0], pts.get(0)[1], 0 });
        if (total <= 0) {
            return out;
        }
        double target = f * total;
        double acc = 0;
        for (int i = 1; i < pts.size(); i++) {
            double s = seg(pts, i);
            if (acc + s >= target) {
                double t = s <= 0 ? 0 : (target - acc) / s;
                double[] a = pts.get(i - 1);
                double[] b = pts.get(i);
                out.add(new double[] { a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, f });
                return out;
            }
            acc += s;
            out.add(new double[] { pts.get(i)[0], pts.get(i)[1], acc / total });
        }
        return out;
    }

    /** Ti le (0..1) cua dinh polyline gan (lat,lng) nhat; dung de uoc tinh phan con lai khi co vi tri that. */
    public static double nearestFraction(List<double[]> pts, double lat, double lng) {
        double total = length(pts);
        if (pts.size() < 2 || total <= 0) {
            return 0;
        }
        double best = Double.MAX_VALUE;
        double bestAcc = 0;
        double acc = 0;
        for (int i = 0; i < pts.size(); i++) {
            if (i > 0) {
                acc += seg(pts, i);
            }
            double d = Support.distanceKm(pts.get(i)[0], pts.get(i)[1], lat, lng);
            if (d < best) {
                best = d;
                bestAcc = acc;
            }
        }
        return bestAcc / total;
    }

    /** Rut gon con toi da max diem (giu dau va cuoi). shortcut: lay mau deu theo chi so, khong phai Douglas-Peucker. */
    public static List<double[]> simplify(List<double[]> pts, int max) {
        if (pts.size() <= max || max < 2) {
            return pts;
        }
        List<double[]> out = new ArrayList<>(max);
        double step = (pts.size() - 1) / (double) (max - 1);
        for (int i = 0; i < max - 1; i++) {
            out.add(pts.get((int) Math.round(i * step)));
        }
        out.add(pts.get(pts.size() - 1));
        return out;
    }
}
