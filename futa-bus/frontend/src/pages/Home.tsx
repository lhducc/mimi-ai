import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Alert, Img, Spinner } from '../components/Shared';
import { PromoCard, RouteCard } from '../customer/CustomerParts';
import SearchBox, { searchUrl } from '../customer/SearchBox';
import { addDays, todayStr, useLoad } from '../customer/util';

const HEROES = ['/images/hero-1.jpg', '/images/hero-2.jpg', '/images/hero-3.jpg'];

export default function Home() {
  const nav = useNavigate();
  const [hero, setHero] = useState(0);
  const routes = useLoad(() => api.popularRoutes(), []);
  const promos = useLoad(() => api.promotions(), []);

  useEffect(() => {
    const t = setInterval(() => setHero((h) => (h + 1) % HEROES.length), 5000);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <div className="c-promo-banner">
        <div className="container">
          <Img srcs={['/images/banners/promo-tet.jpg']} alt="Ưu đãi vé xe khách giảm đến 150K" fallbackLabel="Ưu đãi vé xe khách giảm đến 150K" className="c-promo-banner-img" />
        </div>
      </div>
      <section className="c-hero">
        <div className="c-hero-img">
          <Img srcs={[HEROES[hero]]} alt="Xe Phương Trang" fallbackLabel=" " className="c-hero-photo" />
        </div>
        <div className="container c-hero-in">
          <h1>Đặt vé xe Phương Trang, chọn đúng chỗ bạn thích</h1>
          <p>Hơn 18 tuyến, giữ chỗ 10 phút, trả tiền qua ví MoMo.</p>
          <p className="c-weekly">🎁 Nhập <code className="c-code">THU4XE</code> mỗi thứ 4</p>
          <SearchBox />
        </div>
      </section>

      <div className="container">
        <section className="c-section">
          <div className="row spread">
            <h2>Tuyến phổ biến</h2>
          </div>
          {routes.loading && <Spinner />}
          {routes.error && <Alert>{routes.error}</Alert>}
          <div className="c-grid c-routes">
            {(routes.data ?? []).map((r) => (
              <RouteCard
                key={r.id}
                r={r}
                onPick={(x) => nav(searchUrl({ origin: x.origin_city, dest: x.dest_city, date: addDays(todayStr(), 1), passengers: 1 }))}
              />
            ))}
          </div>
        </section>

        <section className="c-section">
          <div className="row spread">
            <h2>Khuyến mãi</h2>
            <Link to="/khuyen-mai">Xem tất cả</Link>
          </div>
          {promos.loading && <Spinner />}
          {promos.error && <Alert>{promos.error}</Alert>}
          <div className="c-grid c-promos">
            {(promos.data ?? [])
              .filter((p) => p.state === 'ACTIVE')
              .slice(0, 4)
              .map((p) => (
                <PromoCard key={p.code} p={p} />
              ))}
          </div>
        </section>
      </div>
    </>
  );
}


