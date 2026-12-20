# For a NixOS server: starts /srv/geliospace/update.sh every two minutes. Everything in
# /srv/geliospace is edited on the server, so a new app there needs no change here.
{ config, ... }:
{
  systemd.services.geliospace = {
    description = "Run the newest release of the Geliospace apps";
    after = [ "docker.service" "network-online.target" ];
    wants = [ "network-online.target" ];
    requires = [ "docker.service" ];
    # Until the files are put there, there is nothing to run.
    unitConfig.ConditionPathExists = "/srv/geliospace/update.sh";
    path = [ config.virtualisation.docker.package ];
    # Where `docker login` keeps the token for the private images.
    environment.HOME = "/root";
    serviceConfig = {
      Type = "oneshot";
      TimeoutStartSec = "10min";
    };
    script = "sh /srv/geliospace/update.sh";
  };

  systemd.timers.geliospace = {
    wantedBy = [ "timers.target" ];
    timerConfig = {
      OnBootSec = "1min";
      OnUnitInactiveSec = "2min";
    };
  };
}
