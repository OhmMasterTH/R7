import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useCartStore } from '@/stores/cart';
import type { Product } from '@/types';
import { formatTHB, imageSrc } from '@/utils/format';
import { useToast } from '@/components/toast';

export function ProductCard({ product }: { product: Product }) {
  const add = useCartStore((s) => s.add);
  const toast = useToast();

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35 }}>
      <div className="card group relative flex h-full flex-col overflow-hidden transition hover:shadow-lift">
        <span className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1 bg-gradient-to-r from-gold-500/0 via-gold-500/90 to-gold-500/0" />
        <Link to={`/shop/${product.id}`} className="relative m-3 mb-0 overflow-hidden rounded-xl bg-gradient-to-br from-primary-50 to-gold-50">
          <div className="aspect-square">
            {product.image ? (
              <img src={imageSrc(product.image)} alt={product.name} className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]" loading="lazy" />
            ) : (
              <div className="flex h-full items-center justify-center text-4xl text-gray-300">🛍</div>
            )}
          </div>
          {product.compare_price && product.compare_price > product.price ? (
            <span className="badge absolute left-2.5 top-2.5 bg-primary-600 text-gold-200">
              ลด {Math.round(((product.compare_price - product.price) / product.compare_price) * 100)}%
            </span>
          ) : null}
          {product.stock === 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-sm font-bold text-white">สินค้าหมด</span>}
        </Link>
        <div className="flex flex-1 flex-col p-4 pt-3">
          <Link to={`/shop/${product.id}`} className="line-clamp-1 font-semibold text-ink hover:text-primary-600">
            {product.name}
          </Link>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-bold text-primary-600">{formatTHB(product.price)}</span>
            {product.compare_price && product.compare_price > product.price && (
              <span className="text-xs text-gray-400 line-through">{formatTHB(product.compare_price)}</span>
            )}
          </div>
        </div>
        <div className="mt-auto border-t border-gold-100 bg-mist/70 p-3">
          <button
            className="btn-gold w-full"
            disabled={product.stock === 0}
            onClick={() => {
              add(product.id, 1);
              toast.success('เพิ่มสินค้าลงตะกร้าแล้ว');
            }}
          >
            + ใส่ตะกร้า
          </button>
        </div>
      </div>
    </motion.div>
  );
}