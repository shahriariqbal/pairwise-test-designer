// Categorical teaching example; these constraints are modelling choices,
// not railway booking policy. No original generated suite is bundled.
export function trainPreset() {
 const cities=['Helsinki','Tampere','Turku','Oulu','Rovaniemi'];
 return {
  parameters:[
   {name:'Departure',values:[...cities]},
   {name:'Arrival',values:[...cities]},
   {name:'Date',values:['Weekday','Weekend']},
   {name:'Time',values:['Morning','Afternoon','Evening','Night']},
   {name:'TicketType',values:['Adult','Child','Student','Senior']},
   {name:'SeatPreference',values:['Window','Aisle','No preference']}
  ],
  constraints:[
   {type:'notEqual',left:'Departure',right:'Arrival'},
   {type:'forbid',when:{TicketType:'Child',SeatPreference:'No preference'}},
   {type:'forbid',when:{TicketType:'Senior',SeatPreference:'No preference'}}
  ]
 };
}
