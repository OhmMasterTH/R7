import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <section className="border-b-2 border-gold-500/60 bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700">
      <div className="container-museam py-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <p className="font-ui text-xs tracking-wide text-gold-200">
            <Link to="/" className="hover:text-gold-100">
              หน้าแรก
            </Link>
            <span className="mx-2 text-gold-500/70">/</span>
            <span className="text-primary-100">{title}</span>
          </p>
          <div className="rule-gold mt-4 max-w-md border-gold-400/50" />
          <h1 className="mt-4 text-3xl font-extrabold text-white sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-3 max-w-2xl text-primary-100">{subtitle}</p>}
          {children}
        </motion.div>
      </div>
    </section>
  );
}
