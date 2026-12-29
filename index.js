module.exports = function(app) {
  return {
    id: 'signalk-plugin-ocearo-ui',
    name: 'Ocearo – 3D sailing display',
    description: 'Your boat, the traffic, the sea and the weather in one 3D view',

    start: function(options) {
      app.debug('Starting Ocearo UI Plugin...');
    },

    stop: function() {
      app.debug('Stopping Ocearo UI Plugin...');
    },

    schema: {
      title: "Ocearo UI Configuration",
      type: "object",
      properties: {
        enableFeature: {
          type: "boolean",
          title: "Enable Advanced Features",
          default: false
        }
      }
    },

    uiSchema: {
      enableFeature: {
        "ui:widget": "checkbox"
      }
    }
  };
};
