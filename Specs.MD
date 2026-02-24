## My Life Diary Timeline Map Specification and requirements

# Inputs
The primary input to the app will be a table or list of locations and dates and descriptions and even possibly photos. However I may feed in larger text documents (a biography) and ask Claude to populate the table/list with items. 

#Requirements
-The entire timeline of my life should be connected lines on a map. The app should have a free way of generating the spatial files for the trip on the map based on the origin and destination and method of travel

-The data will need to be user editable in QGIS so that incorrect routes or complex trips like backcountry hikes can be manually edited by me directly in the application database that will update the timeline

-The timeline should also be in a format that I can readily go in and edit after the fact to add new events and trips. You will probably need some sort of tracking method to see new events so that new travel map lines can be generated

-I want you to come up with map symbols that are appropriate to various event categories. For example Vacations, Dwelling Place, Event (graduation, acheiving citizenship, new job), work trips, camping trips, hiking trips, road trips, etc. 

-The map should be user browsable and fully linked to the timeline so if i click on a travel segment or location on the map it will skip immediately to that location in the timeline side of the windows

-The app should be self hosted and easy to update. Build an update interface if needed. 

-The app timeline should be vertically scrollabale from Birth to current day. 

- The database and app should be relatively secure, at least password protected so I can host it online without worrying about someone hacking or editing it. 



# Look and Feel
The map should be linux dark mode hacker 80s style, but with the ability to make it look like Oregon Trail or early video games if I ask to change in the future

Pay extra attention to the icons I described, if necessary pull some open source icon files or .svg or other graphics for things like a house symbol to represent dwelling place and a plane to represent a vacation, etc. 

##
