// Debug script to check why toppings aren't showing up
// Run this in your browser console when viewing a pizza product

// Function to check the current product's data
async function debugToppings() {
  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get('id');
  
  console.log('=== DEBUGGING TOPPINGS ===');
  console.log('Product ID:', productId);
  
  // Check if we can access Supabase
  if (typeof supabase === 'undefined') {
    console.error('Supabase not available');
    return;
  }
  
  try {
    // 1. Check if product exists
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .single();
    
    if (productError) {
      console.error('Error loading product:', productError);
      return;
    }
    
    console.log('Product:', product);
    
    // 2. Check pizza options for this product
    const { data: pizzaOptions, error: pizzaOptionsError } = await supabase
      .from('pizza_options')
      .select('*')
      .eq('product_id', productId);
    
    if (pizzaOptionsError) {
      console.error('Error loading pizza options:', pizzaOptionsError);
      return;
    }
    
    console.log('Pizza Options:', pizzaOptions);
    
    if (!pizzaOptions || pizzaOptions.length === 0) {
      console.log('❌ No pizza options found for this product');
      return;
    }
    
    // 3. Check pizza topping options
    const pizzaOptionIds = pizzaOptions.map(option => option.id);
    console.log('Pizza Option IDs:', pizzaOptionIds);
    
    const { data: toppingOptions, error: toppingOptionsError } = await supabase
      .from('pizza_topping_options')
      .select(`
        topping_id,
        toppings (
          id,
          name
        )
      `)
      .in('pizza_option_id', pizzaOptionIds);
    
    if (toppingOptionsError) {
      console.error('Error loading topping options:', toppingOptionsError);
      return;
    }
    
    console.log('Topping Options:', toppingOptions);
    
    if (!toppingOptions || toppingOptions.length === 0) {
      console.log('❌ No topping options found for this product');
      console.log('💡 You need to populate the pizza_topping_options table');
      return;
    }
    
    // 4. Extract unique toppings
    const toppingsMap = new Map();
    toppingOptions.forEach(item => {
      if (item.toppings && !toppingsMap.has(item.toppings.id)) {
        toppingsMap.set(item.toppings.id, item.toppings);
      }
    });
    
    const uniqueToppings = Array.from(toppingsMap.values());
    console.log('✅ Unique Toppings:', uniqueToppings);
    
  } catch (error) {
    console.error('Debug error:', error);
  }
}

// Run the debug function
debugToppings(); 