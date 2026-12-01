import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { Order } from '../api/types';
import { useCart } from '../cart/CartContext';

/** "Đặt lại": thêm từng món của đơn cũ vào giỏ; món không còn đặt được thì báo lại. */
export function useOrderAgain() {
  const { mutate } = useCart();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function orderAgain(order: Order) {
    setBusy(true);
    setMessage(null);
    const failed: string[] = [];
    let added = 0;
    for (const item of order.items) {
      try {
        await mutate((cartId) =>
          api.addItem(cartId, {
            product_id: item.product_id,
            size: item.size,
            options: item.options.map((o) => o.option_id),
            quantity: item.quantity,
            note: item.note ?? undefined,
          }),
        );
        added++;
      } catch (e) {
        failed.push(`${item.product_name} (${errorMessage(e)})`);
      }
    }
    setBusy(false);
    if (failed.length) setMessage(`Không thêm được: ${failed.join('; ')}.`);
    if (added > 0) navigate('/gio-hang');
  }

  return { orderAgain, message, busy };
}
