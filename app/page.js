'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Link from 'next/link'
import { Search, Lock, MapPin, Phone, Instagram, Loader2, ShoppingCart, Clock, Zap, Gift } from 'lucide-react'

// --- COMPONENTES ---
import ProductModal from '../components/ProductModal'
import CartModal from '../components/CartModal'
import PromoCarousel from '../components/PromoCarousel'
import { useCart } from '../store/useCart'

export default function Home() {
  // --- ESTADOS DE DATOS ---
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  // --- ESTADOS DE NEGOCIO ---
  const [isStoreOpen, setIsStoreOpen] = useState(true)
  const [checkingStore, setCheckingStore] = useState(true)
  const [storeConfig, setStoreConfig] = useState(null)

  // --- ESTADOS DE UI ---
  const [activeCategory, setActiveCategory] = useState('Todos')
  const [searchTerm, setSearchTerm] = useState('')

  // Estados para controlar los Modales
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [isCartOpen, setIsCartOpen] = useState(false)

  // Hook del Carrito (Evita error de hidratación con 'mounted')
  const { cart, addToCart, mounted } = useCart()
  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0)

  // 1. Chequear si la tienda está abierta y obtener ajustes visuales
  const fetchStoreConfig = async () => {
    const { data } = await supabase.from('store_config').select('*').eq('id', 1).single()
    if (data) {
      setIsStoreOpen(data.is_open)
      setStoreConfig(data)
    }
    setCheckingStore(false)
  }

  // 2. Cargar Productos y Categorías
  const fetchData = async () => {
    try {
      // Categorías
      const { data: cats } = await supabase.from('categories').select('*').order('id')
      if (cats) setCategories([{ id: 'all', name: 'Todos' }, ...cats])

      // Productos con sus Extras y Ofertas
      const { data: rawProducts } = await supabase
        .from('products')
        .select(`
            *,
            categories (name),
            special_offers (*),
            product_modifiers (
                group_id,
                modifier_groups (
                    id, name, min_selection, max_selection,
                    modifier_options (id, name, price, is_available)
                )
            )
        `)
        .eq('is_active', true)
        .order('id')

      if (rawProducts) {
        // Formateamos los datos
        const formatted = rawProducts.map(p => ({
          ...p,
          modifiers: p.product_modifiers?.map(pm => pm.modifier_groups) || []
        }))
        setProducts(formatted)
      }
    } catch (err) {
      console.error(err)
    }
  }

  // --- CARGA INICIAL ---
  useEffect(() => {
    async function init() {
      await Promise.all([fetchStoreConfig(), fetchData()])
      setLoading(false)
    }
    init()
  }, [])

  // --- FILTROS ---
  const filteredProducts = products.filter(p => {
    const matchesCategory = activeCategory === 'Todos' || p.categories?.name === activeCategory
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesCategory && matchesSearch
  })

  // Pantalla de carga inicial para evitar el parpadeo
  if (checkingStore) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-[#4A3B32] mb-4" size={48} />
        <p className="text-[#4A3B32]/60 font-bold tracking-widest uppercase text-sm animate-pulse">
          Preparando la cocina...
        </p>
      </div>
    )
  }

  // --- RENDER: PANTALLA "CERRADO" ---
  if (!isStoreOpen) {
    return (
      <div className="fixed inset-0 z-[100] bg-[#FAF7F2] flex flex-col items-center justify-center text-center p-6 text-[#4A3B32]">
        <div className="absolute inset-0 opacity-30 bg-[url('https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=1200')] bg-cover bg-center"></div>
        <div className="relative z-10 bg-[#FAF7F2]/80 p-8 rounded-3xl border border-red-900/50 backdrop-blur-md shadow-2xl">
          <Clock size={48} className="text-red-500 mx-auto mb-4" />
          <h1 className="text-5xl font-black italic mb-2">CERRADO</h1>
          <p className="text-[#4A3B32]/80 mb-4">Estamos preparando las mejores burgers.</p>
          <div className="bg-white px-4 py-2 rounded-lg border border-[#4A3B32]/10 inline-block">
            <span className="text-red-500 font-bold">ABRIMOS 20:00 HS</span>
          </div>
        </div>
      </div>
    )
  }

  // --- RENDER PRINCIPAL ---
  return (
    <div className="min-h-screen bg-[#FAF7F2] font-sans text-[#4A3B32] pb-24">

      {/* HERO BANNER - LOGO EXCLUSIVO */}
      <div className="relative pt-12 pb-8 bg-[#FAF7F2] flex flex-col items-center justify-center text-center w-full">
        <img src="/logo.svg" alt="Gusto" className="w-full max-w-lg px-4 object-contain drop-shadow-sm" />
      </div>

      {/* BARRA DE NAVEGACIÓN STICKY */}
      <div className="sticky top-0 z-30 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#4A3B32]/10 shadow-sm">
        <div className="max-w-6xl mx-auto p-4 space-y-4">

          {/* Buscador */}
          <div className="relative">
            <Search className="absolute left-3 top-3 text-[#4A3B32]/60" size={20} />
            <input
              type="text" placeholder="¿Qué se te antoja hoy?"
              className="w-full bg-white border border-[#4A3B32]/20 rounded-xl py-3 pl-10 pr-4 text-[#4A3B32] placeholder-[#4A3B32]/50 focus:border-[#4A3B32] focus:ring-1 focus:ring-[#4A3B32] outline-none transition"
              value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Categorías */}
          <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar hide-scrollbar">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.name)}
                className={`whitespace-nowrap px-5 py-2 rounded-full font-bold text-sm transition-all border ${activeCategory === cat.name ? 'bg-[#4A3B32] text-[#FAF7F2] border-[#4A3B32] shadow-lg' : 'bg-transparent text-[#4A3B32]/70 border-[#4A3B32]/20 hover:border-[#4A3B32]/50 hover:text-[#4A3B32]'}`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* CARRUSEL DE PROMOS */}
      <PromoCarousel />

      {/* GRILLA DE PRODUCTOS */}
      <main className="max-w-6xl mx-auto p-4 sm:p-6">
        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#4A3B32]" size={40} /></div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map(product => (
                <div key={product.id} onClick={() => product.stock !== 0 && setSelectedProduct(product)} className={`bg-white border border-[#4A3B32]/10 rounded-2xl overflow-hidden transition-all group relative ${product.stock === 0 ? 'opacity-75 cursor-not-allowed grayscale-[0.2]' : 'hover:border-[#4A3B32]/30 cursor-pointer shadow-sm hover:shadow-md'}`}>

                  {/* 🔥 CONTENEDOR DE ETIQUETAS 🔥 */}
                  <div className="absolute top-2 left-2 z-20 flex flex-col items-start gap-1.5">

                    {/* 1. Etiqueta de la Oferta Vinculada (Amarilla) */}
                    {product.special_offers && product.special_offers.is_active !== false && (
                      <div className="bg-yellow-500 text-black font-black text-[10px] uppercase tracking-widest px-2 py-1 rounded shadow-lg flex items-center gap-1 animate-pulse">
                        <Gift size={12} /> {product.special_offers.discount_value}
                      </div>
                    )}

                    {/* Etiqueta de Stock */}
                    {product.stock !== null && product.stock !== undefined && product.stock <= 5 && product.stock > 0 && (
                      <div className="bg-orange-500 text-white font-black text-[9px] uppercase tracking-widest px-2 py-1 rounded shadow-lg flex items-center gap-1 animate-pulse">
                        ¡Últimos {product.stock}!
                      </div>
                    )}
                    {product.stock === 0 && (
                      <div className="bg-red-600 text-white font-black text-[10px] uppercase tracking-widest px-2 py-1 rounded shadow-lg flex items-center gap-1">
                        AGOTADO
                      </div>
                    )}

                    {/* 2. Etiquetas de Texto (Rojas) - Con filtro anti-duplicados */}
                    {product.promo_tag && product.promo_tag.split(',').map((tag, index) => {
                      const cleanTag = tag.trim().toUpperCase();
                      const offerTag = product.special_offers?.discount_value?.toUpperCase();

                      // Si la etiqueta está vacía o dice exactamente lo mismo que la oferta (ej: 2X1), no la mostramos
                      if (cleanTag === "" || cleanTag === offerTag) return null;

                      return (
                        <div key={index} className="bg-[#4A3B32] text-[#FAF7F2] font-black text-[9px] uppercase tracking-widest px-2 py-1 rounded shadow-lg flex items-center gap-1">
                          <Zap size={10} /> {cleanTag}
                        </div>
                      );
                    })}
                  </div>

                  <div className="h-48 overflow-hidden relative">
                    {product.image_url ? (
                      <img src={product.image_url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full bg-[#4A3B32]/5 flex items-center justify-center text-4xl">🍔</div>
                    )}
                    <div className="absolute bottom-2 right-2 bg-[#4A3B32]/90 backdrop-blur text-[#FAF7F2] px-3 py-1 rounded-lg font-bold border border-[#4A3B32]">${product.price}</div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-2xl font-serif text-[#4A3B32] mb-1 leading-tight">{product.name}</h3>
                    <p className="text-sm text-[#4A3B32]/70 line-clamp-2">{product.description}</p>
                    <button className="mt-4 w-full bg-transparent border border-[#4A3B32] hover:bg-[#4A3B32] text-[#4A3B32] hover:text-[#FAF7F2] font-bold uppercase tracking-widest text-xs py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2">Ver Detalles</button>
                  </div>
                </div>
              ))}
            </div>
            {filteredProducts.length === 0 && <div className="text-center py-20 text-[#4A3B32]/60"><p className="text-lg">No encontramos productos 😔</p></div>}
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-[#4A3B32] text-[#FAF7F2] border-t border-[#4A3B32] mt-12 py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center md:items-start gap-10">
          <div className="text-center md:text-left">
            <img src="/logo.svg" alt="Gusto" className="h-20 w-auto invert opacity-90 mx-auto md:mx-0 object-contain" />
            <p className="text-[#FAF7F2]/80 font-medium text-sm mt-4">El verdadero sabor,<br />directo a donde estés.</p>
          </div>

          <div className="flex flex-col items-center md:items-end gap-4">
            <div className="text-center md:text-right space-y-1">
              <p className="text-[#FAF7F2]/90 font-bold text-sm">Calle San Martín 123, Catamarca</p>
              <p className="text-[#FAF7F2]/60 text-xs uppercase tracking-widest">Lunes a Lunes • 15:00 a 20:30</p>
            </div>
            <div className="flex gap-4">
              <a href="https://www.instagram.com/gusto.ok/" target="_blank" rel="noopener noreferrer" className="p-3 bg-white/10 rounded-full text-[#FAF7F2] hover:bg-[#FAF7F2] hover:text-[#4A3B32] transition" title="Instagram">
                <Instagram size={20} />
              </a>
              <a href="https://wa.me/qr/YIQG3BJC7FFUC1" target="_blank" rel="noopener noreferrer" className="p-3 bg-white/10 rounded-full text-[#FAF7F2] hover:bg-[#FAF7F2] hover:text-[#4A3B32] transition" title="WhatsApp">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.888-.788-1.489-1.761-1.663-2.06-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.82 9.82 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto text-center text-[#FAF7F2]/40 text-xs mt-10 pt-6 border-t border-[#FAF7F2]/10 flex flex-col md:flex-row justify-between items-center gap-2">
          <span>© 2026 Gusto. Todos los derechos reservados.</span>
          <span>Creado por webdesigner.com</span>
        </div>
      </footer>

      {/* BOTONES FLOTANTES */}
      <Link href="/admin" className="fixed bottom-6 left-6 z-40 bg-[#FAF7F2]/80 backdrop-blur-md border border-[#4A3B32]/20 p-3 rounded-full text-[#4A3B32]/70 hover:bg-[#4A3B32] hover:text-[#FAF7F2] hover:border-[#4A3B32] transition-all shadow-2xl group"><Lock size={20} className="group-hover:scale-110 transition-transform" /></Link>

      <button onClick={() => setIsCartOpen(true)} className="fixed bottom-6 right-6 z-40 bg-[#4A3B32] text-[#FAF7F2] p-4 rounded-full shadow-xl hover:bg-[#FAF7F2] hover:scale-105 transition-all flex items-center justify-center group">
        <ShoppingCart size={24} className="group-hover:rotate-12 transition-transform" />
        {/* Renderiza el contador solo si se montó en el cliente */}
        {mounted && totalItems > 0 && <span className="absolute -top-2 -right-2 bg-yellow-400 text-black font-black text-xs w-6 h-6 flex items-center justify-center rounded-full border-2 border-black animate-in zoom-in">{totalItems}</span>}
      </button>

      {/* --- MODALES --- */}
      <ProductModal
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(item) => {
          addToCart(item)
          setIsCartOpen(true)
        }}
      />

      <CartModal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />

    </div>
  )
}