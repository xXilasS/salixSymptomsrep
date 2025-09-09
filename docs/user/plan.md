salix@Salix:~/salix-sop-system$ cd /home/salix/salix-sop-system/backend && node -e "
> const mongoose = require('mongoose');
> const dotenv = require('dotenv');
> dotenv.config();
> 
> mongoose.connect(process.env.MONGODB_URI).then(async () => {
>   const Tenant = require('./src/models/Tenant');
>   const Location = require('./src/models/Location');
>   
>   const tenants = await Tenant.find();
>   const locations = await Location.find();
>   
>   console.log('Tenants:', tenants.length);
>   console.log('Locations:', locations.length);
>   
>   if (tenants.length > 0) {
>     console.log('First tenant:', tenants[0].companyName, tenants[0]._id);
>   }
>   if (locations.length > 0) {
>     console.log('First location:', locations[0].name, locations[0]._id);
>   }
>   
>   mongoose.disconnect();
> }).catch(console.error);
> "
Tenants: 0
Locations: 0