'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../../../lib/supabase'
import { useParams } from 'next/navigation'
import { Clock, Utensils, Truck, CheckCircle, Loader2, MapPin, Package, Receipt } from 'lucide-react'
import Link from 'next/link'

// Diccionario de estados para la barra de progreso
const STATUS_STEPS = {
  'pending': { step: 1, label: 'Pendiente', desc: 'Esperando confirmación', icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500' },
  'cooking': { step: 2, label: 'En Cocina', desc: 'Marchando las burgers', icon: Utensils, color: 'text-red-500', bg: 'bg-red-500' },
  'delivery': { step: 3, label: 'En Camino', desc: 'Llevando tu pedido', icon: Truck, color: 'text-blue-500', bg: 'bg-blue-500' },
  'completed': { step: 4, label: 'Entregado', desc: '¡A disfrutar!', icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-500' }
}

export default function PedidoTrackingPage() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!id) return

    // 1. Buscamos el pedido inicial
    const fetchOrder = async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('id', id)
        .single()

      if (error || !data) {
        setError(true)
      } else {
        setOrder(data)
      }
      setLoading(false)
    }

    fetchOrder()

    // 2. Nos suscribimos a los cambios EN VIVO de este pedido exacto
    const channel = supabase
      .channel(`order_tracking_${id}`)
      .on('postgres_changes', { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'orders', 
          filter: `id=eq.${id}` 
        }, 
        (payload) => {
          setOrder(prev => ({ ...prev, status: payload.new.status }))
          
          // Efecto de sonido cuando cambia de estado
          try {
             const audio = new Audio('https://cdn.freesound.org/previews/274/274183_4322723-lq.mp3')
             audio.play().catch(e => console.log('Audio error', e))
          } catch(e) {}
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [id])

  if (loading) return <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center"><Loader2 className="animate-spin text-[#4A3B32]" size={48} /></div>
  
  if (error || !order) return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center text-[#4A3B32] p-4 text-center">
        <Package size={64} className="text-[#4A3B32]/40 mb-4"/>
        <h1 className="text-2xl font-black italic">PEDIDO NO ENCONTRADO</h1>
        <p className="text-[#4A3B32]/60">Revisá que el link sea correcto.</p>
        <Link href="/" className="mt-6 bg-[#4A3B32] px-6 py-2 rounded-xl font-bold hover:bg-black transition">Volver al Menú</Link>
    </div>
  )

  const currentStep = STATUS_STEPS[order.status]?.step || 1

  return (
    <div className="min-h-screen bg-[#FAF7F2] font-sans text-[#4A3B32]/90 pb-12">
      {/* HEADER */}
      <div className="bg-white border-b border-[#4A3B32]/10 p-4 text-center sticky top-0 z-20 shadow-xl">
         <h1 className="font-black text-2xl italic text-[#4A3B32] tracking-tighter title-script">Gusto</h1>
         <p className="text-[#4A3B32]/70 font-bold text-sm tracking-widest uppercase mt-1">Pedido #{order.id}</p>
      </div>

      <div className="max-w-xl mx-auto p-4 sm:p-6 space-y-6 mt-4">
        
        {/* BARRA DE PROGRESO */}
        <div className="bg-white border border-[#4A3B32]/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
            <div className={`absolute top-0 left-0 w-full h-2 ${STATUS_STEPS[order.status]?.bg} transition-colors duration-500`}></div>
            
            <h2 className="text-center text-xl font-black text-[#4A3B32] mb-8">Estado de tu Pedido</h2>
            
            <div className="relative">
                {/* Línea conectora de fondo */}
                <div className="absolute left-[28px] top-0 bottom-0 w-1 bg-[#4A3B32]/5 z-0"></div>
                {/* Línea conectora activa */}
                <div className={`absolute left-[28px] top-0 w-1 ${STATUS_STEPS[order.status]?.bg} z-0 transition-all duration-1000 ease-in-out`} style={{ height: `${((currentStep - 1) / 3) * 100}%` }}></div>

                <div className="space-y-8 relative z-10">
                    {Object.entries(STATUS_STEPS).map(([statusKey, info]) => {
                        const isCompleted = currentStep > info.step
                        const isCurrent = currentStep === info.step
                        const Icon = info.icon

                        return (
                            <div key={statusKey} className={`flex items-center gap-4 transition-all duration-500 ${isCurrent ? 'scale-105' : isCompleted ? 'opacity-50' : 'opacity-30 grayscale'}`}>
                                <div className={`w-14 h-14 rounded-full flex items-center justify-center border-4 ${isCurrent || isCompleted ? `border-black ${info.bg} text-[#4A3B32] shadow-[0_0_15px_rgba(0,0,0,0.5)]` : 'border-[#4A3B32]/20 bg-white text-[#4A3B32]/60'}`}>
                                    <Icon size={24} className={isCurrent ? 'animate-bounce' : ''} />
                                </div>
                                <div>
                                    <h3 className={`font-black text-lg uppercase tracking-wide ${isCurrent ? info.color : 'text-[#4A3B32]/70'}`}>{info.label}</h3>
                                    <p className="text-sm text-[#4A3B32]/60">{info.desc}</p>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>

        {/* DETALLES DEL PEDIDO */}
        <div className="bg-white border border-[#4A3B32]/10 rounded-2xl p-6 shadow-lg">
            <h3 className="font-bold text-[#4A3B32]/70 uppercase tracking-widest text-sm flex items-center gap-2 mb-4"><Receipt size={16}/> Resumen</h3>
            
            <div className="space-y-3 mb-6">
                {order.order_items.map(item => (
                    <div key={item.id} className="flex justify-between text-sm">
                        <div>
                           <span className="text-red-500 font-bold mr-2">{item.quantity}x</span>
                           <span className="text-[#4A3B32]/90 font-medium">{item.product_name}</span>
                           {item.options && <p className="text-[10px] text-[#4A3B32]/60 ml-6">+ {item.options}</p>}
                        </div>
                        <span className="text-[#4A3B32]/70 font-medium">${item.price * item.quantity}</span>
                    </div>
                ))}
            </div>

            <div className="border-t border-[#4A3B32]/10 pt-4 flex justify-between items-center">
                <span className="text-[#4A3B32]/70 font-bold">Total:</span>
                <span className="text-2xl font-black text-[#4A3B32]">${order.total}</span>
            </div>
        </div>

        {/* INFO EXTRA */}
        <div className="bg-white border border-[#4A3B32]/10 rounded-2xl p-6 shadow-lg text-sm text-[#4A3B32]/70">
            <p className="flex items-start gap-2 mb-2"><span className="font-bold text-[#4A3B32]/80">Cliente:</span> {order.customer_name}</p>
            <p className="flex items-start gap-2 mb-2"><span className="font-bold text-[#4A3B32]/80">Entrega:</span> {order.delivery_method === 'delivery' ? '🛵 Envío a Domicilio' : '🏪 Retiro en Local'}</p>
            {order.delivery_method === 'delivery' && (
                <p className="flex items-start gap-2"><MapPin size={16} className="shrink-0 mt-0.5 text-red-500"/><span className="line-clamp-2">{order.customer_address}</span></p>
            )}
        </div>

      </div>
    </div>
  )
}