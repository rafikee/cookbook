window.R.push(
  {
    id: 'karak-tea',
    section: 'drinks',
    name: 'Karak tea',
    ar: 'شاي كرك',
    lede: 'Whole spices toasted dry, boiled with black tea and sugar, and coloured with evaporated milk.',
    serves: 4,
    time: '20 min',
    ingredients: [
      {text:'1 tsp seeds or 10 pods', item:'cardamom, opened'},
      {text:'1 to 3', item:'cinnamon sticks'},
      {text:'1 or 2', item:'cloves'},
      {item:'A tiny bit of saffron'},
      {item:'A tiny bit of coloured peppercorns'},
      {q:1, u:'inch', item:'fresh ginger'},
      {text:'4 to 5 cups', item:'water', opt:'or half water, half milk'},
      {text:'2 to 3 tbsp, max 4', item:'sugar'},
      {text:'3 to 4 bags or ½ cup loose', item:'black tea'},
      {text:'¼ cup to start', item:'evaporated milk'}
    ],
    steps: [
      {t:'<b>Toast.</b> Heat the spices and ginger in a dry saucepan.', min:3},
      {t:'<b>Boil.</b> Add the water and let it boil and take on the flavour.'},
      {t:'<b>Tea.</b> Add the sugar and tea and boil several minutes, tasting. Don’t let the tea sit forever.', min:5},
      {t:'<b>Milk.</b> Add evaporated milk a little at a time until the colour looks right.'},
      {t:'<b>Serve.</b> Remove the bags and strain.'}
    ]
  },
  {
    id: 'lemonade',
    section: 'drinks',
    name: 'Lemonade with blossom water',
    lede: 'Whole chopped lemons macerated in sugar, squeezed by hand, diluted and scented with a little orange blossom water.',
    makes: 'About 3 small glasses',
    time: '30 min',
    ingredients: [
      {text:'3 large or 4 medium (½ kg)', item:'lemons', opt:'limes work too'},
      {q:100, u:'g', item:'sugar (about ½ cup)'},
      {text:'2 to 4 cups', item:'water'},
      {text:'1 tsp or less', item:'orange blossom water (zahr)'},
      {item:'Lots of ice'}
    ],
    steps: [
      {t:'<b>Chop.</b> Wash and peel the lemons, chop them small and put them in a bowl with the peel and sugar.'},
      {t:'<b>Macerate.</b> Mix and refrigerate.', min:20},
      {t:'<b>Squeeze.</b> Work the mix with your hands and strain the liquid into a pitcher.'},
      {t:'<b>Dilute.</b> Add a little over 2 cups water, up to 4, and the blossom water.'},
      {t:'<b>Serve.</b> Over lots of ice.'}
    ],
    tips: [{h:'Second pass', p:'Pour more water over the squeezed pulp, let it sit a few minutes and squeeze again.'}]
  },
  {
    id: 'zhourat',
    section: 'drinks',
    name: 'Herbal tea blend',
    ar: 'شاي زهورات',
    lede: 'A Syrian zhourat mix of dried flowers and herbs in equal parts, kept airtight and steeped by the teaspoon.',
    makes: 'A jar',
    time: '5 min',
    ingredients: [
      {item:'Jasmine'},
      {item:'Milk thistle'},
      {item:'Valerian'},
      {item:'Ginger'},
      {item:'Mint'},
      {item:'Chamomile'},
      {item:'Roselle / hibiscus'},
      {item:'Anise (yansoon)'},
      {item:'Thyme (za’atar)'},
      {item:'Marshmallow root'},
      {item:'Violet'},
      {item:'Damask rose'},
      {item:'Hyssop, lavender, rosemary, rose, fennel seed, lemon balm', opt:'from the Arabic list'}
    ],
    steps: [
      {t:'<b>Blend.</b> Mix equal amounts of the dried loose herbs and store airtight somewhere cool and dry.'},
      {t:'<b>Steep.</b> 1 tsp per cup of hot water for a few minutes.', min:4}
    ]
  }
);
