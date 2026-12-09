import { supabase } from './supabase';

export type ShippingAddress = {
  id?: string;
  contact_name: string;
  phone: string;
  company_name: string;
  ice: string;
  address_line: string;
  city: string;
};

export async function loadDefaultAddress(userId: string): Promise<ShippingAddress | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('shipping_addresses')
    .select('id, contact_name, phone, company_name, ice, address_line, city')
    .eq('user_id', userId)
    .eq('is_default', true)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    contact_name: data.contact_name || '',
    phone: data.phone || '',
    company_name: data.company_name || '',
    ice: data.ice || '',
    address_line: data.address_line || '',
    city: data.city || 'Casablanca',
  };
}

export async function upsertDefaultAddress(userId: string, address: ShippingAddress) {
  if (!supabase) throw new Error('Connexion absente');
  await supabase.from('profiles').upsert({
    id: userId,
    full_name: address.contact_name,
    phone: address.phone,
    updated_at: new Date().toISOString(),
  });

  if (address.id) {
    const { error } = await supabase
      .from('shipping_addresses')
      .update({
        contact_name: address.contact_name,
        phone: address.phone,
        company_name: address.company_name,
        ice: address.ice,
        address_line: address.address_line,
        city: address.city,
        is_default: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', address.id)
      .eq('user_id', userId);
    if (error) throw error;
    return;
  }

  await supabase
    .from('shipping_addresses')
    .update({ is_default: false, updated_at: new Date().toISOString() })
    .eq('user_id', userId);

  const { error } = await supabase.from('shipping_addresses').insert({
    user_id: userId,
    contact_name: address.contact_name,
    phone: address.phone,
    company_name: address.company_name,
    ice: address.ice,
    address_line: address.address_line,
    city: address.city,
    is_default: true,
  });
  if (error) throw error;
}
